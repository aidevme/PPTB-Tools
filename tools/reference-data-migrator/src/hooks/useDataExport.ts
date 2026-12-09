import { useCallback, useEffect, useRef, useState } from 'react';
import { buildDataPackage, serializeData, serializeSchema, UNEXPORTED_TYPES } from '../core';
import { countRecords, getColumns, notify, openSchemaFile, readAssociations, readRecords, saveDataPackage } from '../services';
import type { PickedPackage } from '../services';
import type { ExportedEntity, MigrationSchema, SchemaEntity } from '../types';

/** The steps of the Export data wizard, in order. */
export const EXPORT_STEPS = ['schema', 'review', 'export', 'result'] as const;

/** A step of the Export data wizard. */
export type ExportStep = (typeof EXPORT_STEPS)[number];

/** Where a table is in the export. */
export type ExportTableStatus = 'waiting' | 'exporting' | 'done' | 'failed' | 'stopped' | 'skipped';

/** What the review found about one schema table, and how its export went. */
export interface ExportTable {
    name: string;
    displayName: string;
    /** The fields that will be exported. */
    fieldCount: number;
    hasFilter: boolean;
    relationshipCount: number;
    /** The estimated record count; `null` when Dataverse couldn't count it, `undefined` while counting. */
    count: number | null | undefined;
    /** Schema fields the table no longer has, or that can't be migrated any more; they're skipped. */
    missingFields: string[];
    /** Schema fields whose type the export doesn't write yet; they're skipped. */
    unexportedFields: string[];
    /** True when the table doesn't exist in the source environment; it's skipped. */
    tableMissing: boolean;
    /** True while its columns are being checked. */
    checking: boolean;
    status: ExportTableStatus;
    /** Records read so far. */
    read: number;
    error: string | null;
}

/** The outcome of an export. */
export interface ExportResult {
    /** The saved file, or `null` when it wasn't saved (yet). */
    path: string | null;
    totalRecords: number;
    warnings: string[];
    /** True when the user stopped the export before every table was read. */
    stopped: boolean;
}

/** What {@link useDataExport} returns: the wizard's state and its actions. */
export interface DataExport {
    step: ExportStep;
    setStep: (step: ExportStep) => void;
    schema: MigrationSchema | null;
    /** Where the schema came from: a file path, or "Create schema". */
    schemaSource: string | null;
    tables: ExportTable[];
    /** True while the review checks columns and counts records. */
    reviewing: boolean;
    running: boolean;
    stopping: boolean;
    result: ExportResult | null;
    /** True while the save dialog is open. */
    saving: boolean;
    loadSchemaFile: () => Promise<void>;
    applySchema: (schema: MigrationSchema, source: string) => void;
    runExport: () => Promise<void>;
    stop: () => void;
    savePackage: () => Promise<void>;
    /** The package the last export built, for Import data; `null` before an export finished. */
    getPackage: () => PickedPackage | null;
}

function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

function initialTable(entity: SchemaEntity): ExportTable {
    return {
        name: entity.name,
        displayName: entity.displayName,
        fieldCount: entity.fields.length,
        hasFilter: Boolean(entity.filter),
        relationshipCount: entity.relationships.length,
        count: undefined,
        missingFields: [],
        unexportedFields: entity.fields.filter((f) => UNEXPORTED_TYPES.has(f.type)).map((f) => f.name),
        tableMissing: false,
        checking: true,
        status: 'waiting',
        read: 0,
        error: null,
    };
}

/**
 * The state of the Export data wizard. It takes a schema (from Create schema or a file), reviews it against the
 * source environment (PPTB's primary connection) — which columns still exist and about how many records each table
 * has — then reads the records and many-to-many associations table by table and builds the data package
 * (`data.xml`, `data_schema.xml`, `[Content_Types].xml`). The package is saved where the user picks; if they cancel
 * the save dialog, it can be saved again. Reads Dataverse only.
 *
 * @param initialSchema - A schema handed over from Create schema, if any.
 * @returns The wizard's state and actions.
 */
export function useDataExport(initialSchema?: MigrationSchema | null): DataExport {
    const [step, setStep] = useState<ExportStep>('schema');
    const [schema, setSchema] = useState<MigrationSchema | null>(null);
    const [schemaSource, setSchemaSource] = useState<string | null>(null);
    const [tables, setTables] = useState<ExportTable[]>([]);
    const [reviewing, setReviewing] = useState(false);
    const [running, setRunning] = useState(false);
    const [stopping, setStopping] = useState(false);
    const [result, setResult] = useState<ExportResult | null>(null);
    const [saving, setSaving] = useState(false);
    const stopRequested = useRef(false);
    const packageBytes = useRef<Uint8Array | null>(null);
    const reviewRun = useRef(0);
    const handedOver = useRef(false);

    const updateTable = useCallback((name: string, change: Partial<ExportTable>) => {
        setTables((current) => current.map((t) => (t.name === name ? { ...t, ...change } : t)));
    }, []);

    // Check every table's columns and count its records, a few tables at a time.
    const review = useCallback(
        async (next: MigrationSchema) => {
            const run = ++reviewRun.current;
            setReviewing(true);
            const queue = [...next.entities];
            const worker = async () => {
                for (let entity = queue.shift(); entity; entity = queue.shift()) {
                    const current = entity;
                    const [columns, count] = await Promise.all([getColumns(current.name).catch(() => null), countRecords(current)]);
                    if (run !== reviewRun.current) return;
                    if (!columns) {
                        updateTable(current.name, { tableMissing: true, checking: false, count: null, status: 'skipped' });
                        continue;
                    }
                    const available = new Set(columns.filter((c) => c.schemaType !== null).map((c) => c.logicalName));
                    const missing = current.fields.filter((f) => !f.primaryKey && !available.has(f.name)).map((f) => f.name);
                    updateTable(current.name, {
                        missingFields: missing,
                        fieldCount: current.fields.length - missing.length,
                        count,
                        checking: false,
                    });
                }
            };
            await Promise.all([worker(), worker(), worker()]);
            if (run === reviewRun.current) setReviewing(false);
        },
        [updateTable],
    );

    const applySchema = useCallback(
        (next: MigrationSchema, source: string) => {
            setSchema(next);
            setSchemaSource(source);
            setTables(next.entities.map(initialTable));
            setResult(null);
            packageBytes.current = null;
            setStep('review');
            void review(next);
        },
        [review],
    );

    // A schema handed over from Create schema starts at the review (once, also under StrictMode's double effects).
    useEffect(() => {
        if (!initialSchema || handedOver.current) return;
        handedOver.current = true;
        applySchema(initialSchema, 'Create schema');
    }, [initialSchema, applySchema]);

    const loadSchemaFile = useCallback(async () => {
        try {
            const opened = await openSchemaFile();
            if (opened) applySchema(opened.schema, opened.path);
        } catch (error) {
            notify('error', 'Couldn’t open the schema', messageOf(error));
        }
    }, [applySchema]);

    const savePackage = useCallback(async () => {
        if (!packageBytes.current) return;
        setSaving(true);
        try {
            const path = await saveDataPackage(packageBytes.current);
            if (path) {
                setResult((current) => (current ? { ...current, path } : current));
                notify('success', 'Data package saved', path);
            }
        } catch (error) {
            notify('error', 'Couldn’t save the data package', messageOf(error));
        } finally {
            setSaving(false);
        }
    }, []);

    const runExport = useCallback(async () => {
        if (!schema) return;
        stopRequested.current = false;
        setRunning(true);
        setStopping(false);
        setStep('export');
        const warnings: string[] = [];
        const exported: ExportedEntity[] = [];
        let total = 0;
        const snapshot = tables;

        for (const entity of schema.entities) {
            const table = snapshot.find((t) => t.name === entity.name);
            if (!table || table.tableMissing) {
                warnings.push(`${entity.displayName}: the table doesn't exist in the source environment; skipped.`);
                continue;
            }
            if (stopRequested.current) {
                updateTable(entity.name, { status: 'stopped' });
                continue;
            }
            updateTable(entity.name, { status: 'exporting', read: 0, error: null });
            const skip = new Set([...table.missingFields, ...table.unexportedFields]);
            if (table.missingFields.length > 0) warnings.push(`${entity.displayName}: skipped columns that no longer exist: ${table.missingFields.join(', ')}.`);
            if (table.unexportedFields.length > 0) warnings.push(`${entity.displayName}: skipped columns whose type isn't exported yet: ${table.unexportedFields.join(', ')}.`);
            try {
                const fields = entity.fields.filter((f) => !skip.has(f.name));
                const records = await readRecords(
                    entity,
                    fields,
                    (read) => updateTable(entity.name, { read }),
                    () => stopRequested.current,
                );
                const associations = [];
                for (const relationship of entity.relationships) {
                    try {
                        associations.push(...(await readAssociations(entity, relationship, records.map((r) => r.id))));
                    } catch (error) {
                        warnings.push(`${entity.displayName}: couldn't read the ${relationship.name} associations: ${messageOf(error)}`);
                    }
                }
                exported.push({ name: entity.name, displayName: entity.displayName, records, associations });
                total += records.length;
                updateTable(entity.name, { status: stopRequested.current ? 'stopped' : 'done', read: records.length });
            } catch (error) {
                warnings.push(`${entity.displayName}: export failed: ${messageOf(error)}`);
                updateTable(entity.name, { status: 'failed', error: messageOf(error) });
            }
        }

        packageBytes.current = buildDataPackage(serializeData(exported, new Date()), serializeSchema(schema));
        const stopped = stopRequested.current;
        setResult({ path: null, totalRecords: total, warnings, stopped });
        setRunning(false);
        setStopping(false);
        setStep('result');
        if (!stopped) await savePackage();
    }, [schema, tables, updateTable, savePackage]);

    const getPackage = useCallback(
        () => (packageBytes.current ? { path: result?.path ?? 'The package Export data just built', bytes: packageBytes.current } : null),
        [result],
    );

    const stop = useCallback(() => {
        stopRequested.current = true;
        setStopping(true);
    }, []);

    return {
        step,
        setStep,
        schema,
        schemaSource,
        tables,
        reviewing,
        running,
        stopping,
        result,
        saving,
        loadSchemaFile,
        applySchema,
        runExport,
        stop,
        savePackage,
        getPackage,
    };
}
