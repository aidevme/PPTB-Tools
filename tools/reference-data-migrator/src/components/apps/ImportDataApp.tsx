import { useState } from 'react';
import {
    Body1,
    Button,
    Dialog,
    DialogActions,
    DialogBody,
    DialogContent,
    DialogSurface,
    DialogTitle,
    MessageBar,
    MessageBarBody,
    ToolbarButton,
} from '@fluentui/react-components';
import { ArrowImportRegular, ArrowLeftRegular, ArrowRightRegular, FolderOpenRegular } from '@fluentui/react-icons';
import { IMPORT_STEPS, useDataImport, type ImportStep } from '../../hooks';
import type { UserMode } from '../../core';
import type { PickedPackage } from '../../services';
import { useImportDataAppStyles } from '../../styles';
import type { ToolConnections } from '../../types';
import { ImportAnalyzeStep } from '../import/ImportAnalyzeStep';
import { ImportFileStep } from '../import/ImportFileStep';
import { ImportProgressStep } from '../import/ImportProgressStep';
import { ImportResultStep } from '../import/ImportResultStep';
import { ImportTargetStep } from '../import/ImportTargetStep';
import { ImportUsersStep } from '../import/ImportUsersStep';
import { StepIndicator } from '../shared/StepIndicator';
import { TaskPage } from './TaskPage';

/** The label of each Import data step. */
export const IMPORT_STEP_LABELS: Record<ImportStep, string> = {
    file: 'Data file',
    target: 'Target',
    users: 'Users',
    analyze: 'Analyze & review',
    import: 'Import',
    result: 'Result',
};

/** Props for {@link ImportDataApp}. */
export interface ImportDataAppProps {
    /** The tool's connections; the secondary one is the default target when there is one. */
    connections: ToolConnections;
    /** Back to the start page. */
    onBack: () => void;
    /** A data package handed over from Export data; the import then starts at the target. */
    initialPackage?: PickedPackage | null;
    /** The choice the Users step starts with (the Settings panel's Import tab); **Map every user to me** when not set. */
    defaultUserMode?: UserMode;
}

/**
 * The Import data task, the only one that writes to Dataverse: open a data package, choose the target, map users,
 * analyze the import against the target (read-only) and review every change, then import after a confirmation that
 * names the target and the totals. **Import another file** starts over.
 */
export function ImportDataApp({ connections, onBack, initialPackage, defaultUserMode }: ImportDataAppProps) {
    const [run, setRun] = useState(0);
    return (
        <ImportWizard
            key={run}
            connections={connections}
            onBack={onBack}
            initialPackage={run === 0 ? initialPackage : null}
            defaultUserMode={defaultUserMode}
            onImportAnother={() => setRun((n) => n + 1)}
        />
    );
}

interface ImportWizardProps extends ImportDataAppProps {
    onImportAnother: () => void;
}

function ImportWizard({ connections, onBack, initialPackage, defaultUserMode, onImportAnother }: ImportWizardProps) {
    const styles = useImportDataAppStyles();
    const importer = useDataImport(initialPackage, connections.secondary ? 'secondary' : 'primary', connections, defaultUserMode);
    const [confirming, setConfirming] = useState(false);
    const { step, pkg, running, needsUsers, analysis, analyzing, result, tables } = importer;
    const environment = (importer.target === 'secondary' ? connections.secondary : connections.primary) ?? null;

    const steps = IMPORT_STEPS.filter((s) => s !== 'users' || needsUsers);
    const isEnabled = (item: ImportStep) => {
        if (running) return item === 'import';
        if (item === 'file') return true;
        if (item === 'target' || item === 'users' || item === 'analyze') return pkg !== null;
        if (item === 'result') return result !== null;
        return false;
    };
    const goToAnalyze = () => {
        if (analysis) importer.setStep('analyze');
        else void importer.analyze();
    };

    const active = tables.filter((t) => !t.tableMissing);
    const toCreate = active.reduce((n, t) => n + t.records.filter((r) => r.action === 'create').length, 0);
    const toUpdate = active.reduce((n, t) => n + t.records.filter((r) => r.action === 'update').length, 0);
    const associations = active.reduce((n, t) => n + t.associations.reduce((m, a) => m + a.targetIds.length, 0), 0);
    const bypassed = importer.bypass ? active.filter((t) => t.bypass).length : 0;

    const commands = (
        <ToolbarButton icon={<FolderOpenRegular />} disabled={running} onClick={() => void importer.openFile()}>
            Open data package
        </ToolbarButton>
    );

    const nav = (text: string, back: ImportStep | null, next: { label: string; disabled: boolean; onClick: () => void; primary?: boolean; icon?: JSX.Element }) => (
        <div className={styles.nav}>
            <Body1 className={styles.navText}>{text}</Body1>
            <div className={styles.navButtons}>
                {back && (
                    <Button icon={<ArrowLeftRegular />} onClick={() => importer.setStep(back)}>
                        {IMPORT_STEP_LABELS[back]}
                    </Button>
                )}
                <Button appearance="primary" icon={next.icon ?? <ArrowRightRegular />} iconPosition={next.icon ? 'before' : 'after'} disabled={next.disabled} onClick={next.onClick}>
                    {next.label}
                </Button>
            </div>
        </div>
    );

    return (
        <TaskPage task="importData" connections={connections} onBack={onBack} backDisabled={running} commands={commands}>
            <div className={styles.body}>
                <StepIndicator steps={steps} labels={IMPORT_STEP_LABELS} step={step} isEnabled={isEnabled} onSelect={importer.setStep} ariaLabel="Import data steps" />
                {step !== 'file' && environment && (
                    <Body1 className={styles.navText}>
                        Target: <strong>{environment.name}</strong> ({environment.url})
                    </Body1>
                )}
                {step === 'file' && <ImportFileStep importer={importer} />}
                {step === 'target' && <ImportTargetStep importer={importer} connections={connections} />}
                {step === 'users' && <ImportUsersStep importer={importer} />}
                {step === 'analyze' && <ImportAnalyzeStep importer={importer} />}
                {step === 'import' && <ImportProgressStep importer={importer} />}
                {step === 'result' && <ImportResultStep importer={importer} environment={environment?.name ?? null} onImportAnother={onImportAnother} />}

                {step === 'file' && nav(pkg ? `${pkg.entities.length} table(s) in the package.` : 'Open a data package to continue.', null, { label: 'Target', disabled: !pkg, onClick: () => importer.setStep('target') })}
                {step === 'target' &&
                    nav('Nothing is written until you confirm the import.', 'file', {
                        label: needsUsers ? 'Users' : 'Analyze',
                        disabled: !environment,
                        onClick: () => (needsUsers ? importer.setStep('users') : goToAnalyze()),
                    })}
                {step === 'users' && nav('The analysis reads the target; nothing is written.', 'target', { label: 'Analyze', disabled: false, onClick: goToAnalyze })}
                {step === 'analyze' &&
                    nav(analysis ? `${(toCreate + toUpdate).toLocaleString()} record(s) will be written to ${environment?.name ?? 'the target'}.` : 'Analyze the target to see what would change.', needsUsers ? 'users' : 'target', {
                        label: 'Import',
                        icon: <ArrowImportRegular />,
                        disabled: !analysis || analyzing || toCreate + toUpdate + associations === 0,
                        onClick: () => setConfirming(true),
                    })}
            </div>
            <Dialog open={confirming} onOpenChange={(_, data) => setConfirming(data.open)}>
                <DialogSurface>
                    <DialogBody>
                        <DialogTitle>Import into {environment?.name}?</DialogTitle>
                        <DialogContent>
                            <p>
                                This creates {toCreate.toLocaleString()} and updates {toUpdate.toLocaleString()} record(s) in {active.length} table(s) of{' '}
                                <strong>{environment?.name}</strong> ({environment?.url}), sets their state, and adds {associations.toLocaleString()}{' '}
                                many-to-many association(s).
                            </p>
                            {environment?.environment === 'Production' && (
                                <MessageBar intent="warning">
                                    <MessageBarBody>{environment.name} is a production environment.</MessageBarBody>
                                </MessageBar>
                            )}
                            <p>
                                {bypassed > 0 ? `Custom business logic is bypassed for ${bypassed} table(s).` : 'Custom business logic runs as usual.'} Records are
                                never deleted. If you stop the import, the records already written stay written.
                            </p>
                            <p>
                                <strong>This import can’t be undone:</strong> updated records keep their new values, and created records stay. To keep a copy
                                of the current data, export these tables from {environment?.name ?? 'the target'} first.
                            </p>
                        </DialogContent>
                        <DialogActions>
                            <Button onClick={() => setConfirming(false)}>Cancel</Button>
                            <Button
                                appearance="primary"
                                onClick={() => {
                                    setConfirming(false);
                                    void importer.runImport(environment ? `${environment.name} (${environment.url})` : importer.target);
                                }}
                            >
                                Import
                            </Button>
                        </DialogActions>
                    </DialogBody>
                </DialogSurface>
            </Dialog>
        </TaskPage>
    );
}
