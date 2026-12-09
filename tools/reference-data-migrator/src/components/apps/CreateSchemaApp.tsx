import { useState } from 'react';
import { Body1, Button, ToolbarButton, Tooltip } from '@fluentui/react-components';
import { ArrowLeftRegular, ArrowRightRegular, DocumentAddRegular, FolderOpenRegular, SaveRegular } from '@fluentui/react-icons';
import type { ToolConfig } from '../../config';
import { SCHEMA_STEPS, useSchemaBuilder } from '../../hooks';
import { useCreateSchemaAppStyles } from '../../styles';
import type { MigrationSchema, ToolConnections } from '../../types';
import { ConfirmDiscardDialog } from '../schema/ConfirmDiscardDialog';
import { SchemaColumnsStep } from '../schema/SchemaColumnsStep';
import { SchemaImportSettingsStep } from '../schema/SchemaImportSettingsStep';
import { SchemaRelationshipsStep } from '../schema/SchemaRelationshipsStep';
import { SchemaStartStep } from '../schema/SchemaStartStep';
import { SCHEMA_STEP_LABELS, SchemaStepper } from '../schema/SchemaStepper';
import { SchemaTablesStep } from '../schema/SchemaTablesStep';
import { SchemaValidateStep } from '../schema/SchemaValidateStep';
import { TaskPage } from './TaskPage';

/** Props for {@link CreateSchemaApp}. */
export interface CreateSchemaAppProps {
    /** The tool's connections; the schema is built from the primary one. */
    connections: ToolConnections;
    /** The tool's saved settings; the Tables step starts its solution filter from them. */
    settings: ToolConfig;
    /** Back to the start page. */
    onBack: () => void;
    /** Opens Export data with the schema built here (it goes into the data package, so nothing is lost). */
    onExport?: (schema: MigrationSchema) => void;
}

/** An action that would lose unsaved schema changes, waiting for the user to confirm it. */
type PendingDiscard = 'back' | 'new' | 'load' | null;

/**
 * The Create schema task, a wizard over the source environment (PPTB's primary connection): start a new schema or
 * load one, choose tables, columns and many-to-many relationships, set the import settings, then validate and save
 * the schema file. It only reads Dataverse; saving writes the file the user picks. Leaving, starting over or loading
 * another file with unsaved changes asks first.
 */
export function CreateSchemaApp({ connections, settings, onBack, onExport }: CreateSchemaAppProps) {
    const styles = useCreateSchemaAppStyles();
    const builder = useSchemaBuilder();
    const [pending, setPending] = useState<PendingDiscard>(null);
    const { step, schema, dirty, filePath, issues } = builder;
    const started = step !== 'start';
    const index = SCHEMA_STEPS.indexOf(step);
    const previous = index > 1 ? SCHEMA_STEPS[index - 1] : null;
    const next = started && index < SCHEMA_STEPS.length - 1 ? SCHEMA_STEPS[index + 1] : null;
    const hasErrors = issues.some((i) => i.severity === 'error');

    const run = (action: Exclude<PendingDiscard, null>) => {
        if (action === 'back') onBack();
        else if (action === 'new') builder.startNew();
        else void builder.loadSchema();
    };
    const guard = (action: Exclude<PendingDiscard, null>) => (dirty ? setPending(action) : run(action));

    const commands = (
        <>
            <ToolbarButton icon={<DocumentAddRegular />} onClick={() => guard('new')}>
                New
            </ToolbarButton>
            <ToolbarButton icon={<FolderOpenRegular />} onClick={() => guard('load')}>
                Load schema
            </ToolbarButton>
            <Tooltip content={hasErrors ? 'Fix the errors in Validate & save first.' : 'Save the schema to a file.'} relationship="description" withArrow>
                <ToolbarButton icon={<SaveRegular />} disabled={!started || hasErrors} onClick={() => void builder.save()}>
                    Save schema
                </ToolbarButton>
            </Tooltip>
        </>
    );

    return (
        <TaskPage task="createSchema" connections={connections} onBack={() => guard('back')} commands={commands}>
            <div className={styles.body}>
                <SchemaStepper step={step} started={started} onSelect={builder.setStep} />
                {step === 'start' && <SchemaStartStep onNew={() => guard('new')} onLoad={() => guard('load')} />}
                {step === 'tables' && <SchemaTablesStep builder={builder} onlySolutionsWithTables={settings.general.onlySolutionsWithTables} />}
                {step === 'columns' && <SchemaColumnsStep builder={builder} />}
                {step === 'relationships' && <SchemaRelationshipsStep builder={builder} />}
                {step === 'settings' && <SchemaImportSettingsStep builder={builder} />}
                {step === 'validate' && <SchemaValidateStep builder={builder} onExport={onExport ? () => onExport(schema) : undefined} />}
                {started && (
                    <div className={styles.nav}>
                        <Body1 className={styles.file}>
                            {filePath ?? 'Not saved yet'}
                            {dirty ? ' · unsaved changes' : ''} · {schema.entities.length} table(s)
                        </Body1>
                        <div className={styles.navButtons}>
                            <Button icon={<ArrowLeftRegular />} disabled={!previous} onClick={() => previous && builder.setStep(previous)}>
                                {previous ? SCHEMA_STEP_LABELS[previous] : 'Previous'}
                            </Button>
                            {next && (
                                <Button
                                    appearance="primary"
                                    icon={<ArrowRightRegular />}
                                    iconPosition="after"
                                    disabled={schema.entities.length === 0}
                                    onClick={() => builder.setStep(next)}
                                >
                                    {SCHEMA_STEP_LABELS[next]}
                                </Button>
                            )}
                        </div>
                    </div>
                )}
            </div>
            <ConfirmDiscardDialog
                open={pending !== null}
                onCancel={() => setPending(null)}
                onConfirm={() => {
                    const action = pending;
                    setPending(null);
                    if (action) run(action);
                }}
            />
        </TaskPage>
    );
}
