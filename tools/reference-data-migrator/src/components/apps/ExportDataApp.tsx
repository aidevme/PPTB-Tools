import { useState } from 'react';
import { Body1, Button, ToolbarButton } from '@fluentui/react-components';
import { ArrowExportLtrRegular, ArrowLeftRegular, FolderOpenRegular } from '@fluentui/react-icons';
import { taskEnvironment } from '../../core';
import { EXPORT_STEPS, useDataExport, type ExportStep } from '../../hooks';
import { useExportDataAppStyles } from '../../styles';
import type { PickedPackage } from '../../services';
import type { MigrationSchema, ToolConnections } from '../../types';
import { ExportProgressStep } from '../export/ExportProgressStep';
import { ExportResultStep } from '../export/ExportResultStep';
import { ExportReviewStep } from '../export/ExportReviewStep';
import { ExportSchemaStep } from '../export/ExportSchemaStep';
import { StepIndicator } from '../shared/StepIndicator';
import { TaskPage } from './TaskPage';

/** The label of each Export data step. */
export const EXPORT_STEP_LABELS: Record<ExportStep, string> = {
    schema: 'Schema',
    review: 'Review',
    export: 'Export',
    result: 'Result',
};

/** Props for {@link ExportDataApp}. */
export interface ExportDataAppProps {
    /** The tool's connections; the data is exported from the primary one. */
    connections: ToolConnections;
    /** Back to the start page. */
    onBack: () => void;
    /** A schema handed over from Create schema; the export then starts at the review. */
    initialSchema?: MigrationSchema | null;
    /** Opens Import data with the package an export built. */
    onImport?: (pkg: PickedPackage) => void;
}

/**
 * The Export data task: open a schema (or take the one from Create schema), review its tables against the source
 * environment, export the records into a data package and save it. **Export another schema** starts over.
 */
export function ExportDataApp({ connections, onBack, initialSchema, onImport }: ExportDataAppProps) {
    // Each run is a fresh wizard; only the first one takes the schema handed over from Create schema.
    const [run, setRun] = useState(0);
    return (
        <ExportWizard
            key={run}
            connections={connections}
            onBack={onBack}
            initialSchema={run === 0 ? initialSchema : null}
            onImport={onImport}
            onExportAnother={() => setRun((n) => n + 1)}
        />
    );
}

interface ExportWizardProps extends ExportDataAppProps {
    onExportAnother: () => void;
}

function ExportWizard({ connections, onBack, initialSchema, onImport, onExportAnother }: ExportWizardProps) {
    const styles = useExportDataAppStyles();
    const exporter = useDataExport(initialSchema);
    const { step, schema, running, reviewing, result, tables } = exporter;
    const environment = taskEnvironment('exportData', connections);
    const exportable = tables.filter((t) => !t.tableMissing).length;

    const isEnabled = (item: ExportStep) => {
        if (running) return item === 'export';
        if (item === 'schema') return true;
        if (item === 'review') return schema !== null;
        if (item === 'result') return result !== null;
        return step === 'export';
    };

    const commands = (
        <ToolbarButton icon={<FolderOpenRegular />} disabled={running} onClick={() => void exporter.loadSchemaFile()}>
            Open schema
        </ToolbarButton>
    );

    return (
        <TaskPage task="exportData" connections={connections} onBack={onBack} backDisabled={running} commands={commands}>
            <div className={styles.body}>
                <StepIndicator steps={EXPORT_STEPS} labels={EXPORT_STEP_LABELS} step={step} isEnabled={isEnabled} onSelect={exporter.setStep} ariaLabel="Export data steps" />
                {step === 'schema' && <ExportSchemaStep onOpen={() => void exporter.loadSchemaFile()} />}
                {step === 'review' && <ExportReviewStep exporter={exporter} environment={environment?.name ?? null} />}
                {step === 'export' && <ExportProgressStep exporter={exporter} />}
                {step === 'result' && <ExportResultStep
                        exporter={exporter}
                        onExportAnother={onExportAnother}
                        onImport={
                            onImport
                                ? () => {
                                      const pkg = exporter.getPackage();
                                      if (pkg) onImport(pkg);
                                  }
                                : undefined
                        }
                    />}
                {step === 'review' && (
                    <div className={styles.nav}>
                        <Body1 className={styles.navText}>
                            {reviewing ? 'Checking the tables…' : `${exportable} of ${tables.length} table(s) will be exported. Nothing is written to Dataverse.`}
                        </Body1>
                        <div className={styles.navButtons}>
                            <Button icon={<ArrowLeftRegular />} onClick={() => exporter.setStep('schema')}>
                                Schema
                            </Button>
                            <Button
                                appearance="primary"
                                icon={<ArrowExportLtrRegular />}
                                disabled={reviewing || exportable === 0 || !environment}
                                onClick={() => void exporter.runExport()}
                            >
                                Export
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </TaskPage>
    );
}
