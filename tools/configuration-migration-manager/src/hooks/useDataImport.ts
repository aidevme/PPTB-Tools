import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DataPackageError, readDataPackage, userReferences, type DataPackage, type UserMode } from '../core';
import {
    analyzeImport,
    notify,
    pickDataPackage,
    runImport,
    saveImportLog,
    type ImportAnalysis,
    type ImportFailure,
    type ImportTablePlan,
    type ImportTarget,
    type PickedPackage,
} from '../services';

/** The steps of the Import data wizard, in order. */
export const IMPORT_STEPS = ['file', 'target', 'users', 'analyze', 'import', 'result'] as const;

/** A step of the Import data wizard. */
export type ImportStep = (typeof IMPORT_STEPS)[number];

/** A data package that was opened, with where it came from. */
export interface LoadedPackage extends DataPackage {
    /** The file path, or a description such as "Export data". */
    source: string;
}

/** The outcome of an import. */
export interface ImportResult {
    created: number;
    updated: number;
    failed: number;
    associated: number;
    failures: ImportFailure[];
    /** True when the user stopped the import; records already written stay written. */
    stopped: boolean;
}

/** What {@link useDataImport} returns: the wizard's state and its actions. */
export interface DataImport {
    step: ImportStep;
    setStep: (step: ImportStep) => void;
    pkg: LoadedPackage | null;
    /** True when the file has owner or user lookups, so the Users step applies. */
    needsUsers: boolean;
    /** The number of distinct users and teams the file refers to. */
    userCount: number;
    target: ImportTarget;
    setTarget: (target: ImportTarget) => void;
    userMode: UserMode;
    setUserMode: (mode: UserMode) => void;
    bypass: boolean;
    setBypass: (bypass: boolean) => void;
    /** The analysis, once it ran for the current target and user mapping. */
    analysis: ImportAnalysis | null;
    tables: ImportTablePlan[];
    analyzing: boolean;
    /** The table being analyzed. */
    analyzingTable: string | null;
    analysisError: string | null;
    running: boolean;
    stopping: boolean;
    /** The pass the import is in. */
    pass: string | null;
    result: ImportResult | null;
    openFile: () => Promise<void>;
    loadPackage: (picked: PickedPackage) => void;
    analyze: () => Promise<void>;
    /** Runs the import; `targetLabel` names the target in the log. **Writes to Dataverse.** */
    runImport: (targetLabel: string) => Promise<void>;
    stop: () => void;
    downloadLog: () => Promise<void>;
}

function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

/**
 * The state of the Import data wizard: open a data package (or take the one Export data just built), choose the
 * target, choose how user references are mapped, analyze the import against the target (read-only), and — after the
 * user confirmed the preview — run it and show the result with the import detail log.
 *
 * @param initialPackage - A package handed over from Export data, if any.
 * @param defaultTarget - The connection selected as the target at first.
 * @returns The wizard's state and actions.
 */
export function useDataImport(initialPackage?: PickedPackage | null, defaultTarget: ImportTarget = 'primary'): DataImport {
    const [step, setStep] = useState<ImportStep>('file');
    const [pkg, setPkg] = useState<LoadedPackage | null>(null);
    const [target, setTargetState] = useState<ImportTarget>(defaultTarget);
    const [userMode, setUserModeState] = useState<UserMode>('me');
    const [bypass, setBypass] = useState(true);
    const [analysis, setAnalysis] = useState<ImportAnalysis | null>(null);
    const [tables, setTables] = useState<ImportTablePlan[]>([]);
    const [analyzing, setAnalyzing] = useState(false);
    const [analyzingTable, setAnalyzingTable] = useState<string | null>(null);
    const [analysisError, setAnalysisError] = useState<string | null>(null);
    const [running, setRunning] = useState(false);
    const [stopping, setStopping] = useState(false);
    const [pass, setPass] = useState<string | null>(null);
    const [result, setResult] = useState<ImportResult | null>(null);
    const stopRequested = useRef(false);
    const logLines = useRef<string[]>([]);
    const handedOver = useRef(false);

    const users = useMemo(() => {
        if (!pkg) return new Map<string, Set<string>>();
        return userReferences(pkg.schema.entities, new Map(pkg.entities.map((e) => [e.name, e.records])));
    }, [pkg]);
    const userCount = [...users.values()].reduce((n, ids) => n + ids.size, 0);

    // A new target or user mapping makes the analysis stale.
    const resetAnalysis = useCallback(() => {
        setAnalysis(null);
        setTables([]);
        setAnalysisError(null);
        setResult(null);
    }, []);
    const setTarget = useCallback(
        (next: ImportTarget) => {
            setTargetState(next);
            resetAnalysis();
        },
        [resetAnalysis],
    );
    const setUserMode = useCallback(
        (next: UserMode) => {
            setUserModeState(next);
            resetAnalysis();
        },
        [resetAnalysis],
    );

    const loadPackage = useCallback(
        (picked: PickedPackage) => {
            try {
                const read = readDataPackage(picked.bytes);
                if (read.entities.length === 0) throw new DataPackageError('The data package has no tables.');
                setPkg({ ...read, source: picked.path });
                resetAnalysis();
                setStep('target');
            } catch (error) {
                notify('error', 'Couldn’t open the data package', messageOf(error));
            }
        },
        [resetAnalysis],
    );

    useEffect(() => {
        if (!initialPackage || handedOver.current) return;
        handedOver.current = true;
        loadPackage(initialPackage);
    }, [initialPackage, loadPackage]);

    const openFile = useCallback(async () => {
        try {
            const picked = await pickDataPackage();
            if (picked) loadPackage(picked);
        } catch (error) {
            notify('error', 'Couldn’t open the data package', messageOf(error));
        }
    }, [loadPackage]);

    const analyze = useCallback(async () => {
        if (!pkg) return;
        setStep('analyze');
        setAnalyzing(true);
        setAnalysisError(null);
        setAnalysis(null);
        setTables([]);
        try {
            const next = await analyzeImport(pkg.schema, pkg.entities, target, userMode, { onTable: setAnalyzingTable });
            setAnalysis(next);
            setTables(next.tables.map((t) => ({ ...t })));
        } catch (error) {
            setAnalysisError(messageOf(error));
        } finally {
            setAnalyzing(false);
            setAnalyzingTable(null);
        }
    }, [pkg, target, userMode]);

    const run = useCallback(async (targetLabel: string) => {
        if (!analysis) return;
        stopRequested.current = false;
        logLines.current = [`# Import detail log, ${new Date().toISOString()}`, `# Target: ${targetLabel}`, 'Table\tRecord\tAction\tResult'];
        setRunning(true);
        setStopping(false);
        setResult(null);
        setStep('import');
        try {
            const outcome = await runImport(analysis, target, bypass, {
                onPass: setPass,
                onTable: (plan) => setTables((current) => current.map((t) => (t.name === plan.name ? { ...plan } : t))),
                log: (line) => logLines.current.push(`${new Date().toISOString()}\t${line}`),
                shouldStop: () => stopRequested.current,
            });
            const sum = (key: 'created' | 'updated' | 'failed' | 'associated') => analysis.tables.reduce((n, t) => n + t[key], 0);
            setResult({ created: sum('created'), updated: sum('updated'), failed: outcome.failures.length, associated: sum('associated'), failures: outcome.failures, stopped: outcome.stopped });
            setTables(analysis.tables.map((t) => ({ ...t })));
            // The records now exist in the target: importing again needs a new analysis.
            setAnalysis(null);
        } catch (error) {
            notify('error', 'The import stopped', messageOf(error));
            setResult({ created: 0, updated: 0, failed: 0, associated: 0, failures: [], stopped: true });
        } finally {
            setRunning(false);
            setStopping(false);
            setPass(null);
            setStep('result');
        }
    }, [analysis, target, bypass]);

    const stop = useCallback(() => {
        stopRequested.current = true;
        setStopping(true);
    }, []);

    const downloadLog = useCallback(async () => {
        try {
            const path = await saveImportLog(logLines.current.join('\r\n') + '\r\n');
            if (path) notify('success', 'Log saved', path);
        } catch (error) {
            notify('error', 'Couldn’t save the log', messageOf(error));
        }
    }, []);

    return {
        step,
        setStep,
        pkg,
        needsUsers: userCount > 0,
        userCount,
        target,
        setTarget,
        userMode,
        setUserMode,
        bypass,
        setBypass,
        analysis,
        tables,
        analyzing,
        analyzingTable,
        analysisError,
        running,
        stopping,
        pass,
        result,
        openFile,
        loadPackage,
        analyze,
        runImport: run,
        stop,
        downloadLog,
    };
}
