import type { ReactNode } from 'react';
import { Body1, Button, MessageBar, MessageBarActions, MessageBarBody, MessageBarTitle, mergeClasses } from '@fluentui/react-components';
import { ArrowExportLtrRegular, BranchForkRegular, ColumnTripleRegular, FilterRegular, SaveRegular, TableRegular } from '@fluentui/react-icons';
import type { SchemaBuilder } from '../../hooks';
import { useSchemaStepStyles, useSchemaValidateStepStyles } from '../../styles';

/** Props for {@link SchemaValidateStep}. */
export interface SchemaValidateStepProps {
    /** The schema being built. */
    builder: SchemaBuilder;
    /** Opens Export data with this schema; the button is hidden when not given. */
    onExport?: () => void;
}

/**
 * The Validate & save step, the CMT's **Validate Schema** and **Save Schema**: a summary of the schema, the issues
 * validation found with a fix where there is one (add the missing tables, or remove the lookup), and **Save schema**,
 * which writes the file the user picks, and **Export data**, which opens Export data with this schema. Errors must be
 * fixed before saving or exporting.
 */
export function SchemaValidateStep({ builder, onExport }: SchemaValidateStepProps) {
    const styles = useSchemaValidateStepStyles();
    const step = useSchemaStepStyles();
    const { schema, issues, tables, adding } = builder;
    const errors = issues.filter((i) => i.severity === 'error');
    const warnings = issues.filter((i) => i.severity === 'warning');
    const known = new Set(tables.data.map((t) => t.logicalName));
    // Each tile has its own icon and palette color (the accent class sets the icon, number and top line colors).
    const tiles: { label: string; value: number; icon: ReactNode; accent: string }[] = [
        { label: 'Tables', value: schema.entities.length, icon: <TableRegular />, accent: styles.brand },
        { label: 'Columns', value: schema.entities.reduce((n, e) => n + e.fields.length, 0), icon: <ColumnTripleRegular />, accent: styles.teal },
        {
            label: 'Relationships',
            value: schema.entities.reduce((n, e) => n + e.relationships.length, 0),
            icon: <BranchForkRegular />,
            accent: styles.berry,
        },
        { label: 'Filtered tables', value: schema.entities.filter((e) => e.filter).length, icon: <FilterRegular />, accent: styles.orange },
    ];

    return (
        <>
            <div className={styles.summary}>
                {tiles.map((tile) => (
                    <div key={tile.label} className={mergeClasses(styles.tile, tile.accent)}>
                        <span className={styles.tileIcon} aria-hidden="true">
                            {tile.icon}
                        </span>
                        <span className={styles.tileText}>
                            <span className={styles.tileValue}>{tile.value}</span>
                            <span className={styles.tileLabel}>{tile.label}</span>
                        </span>
                    </div>
                ))}
            </div>
            <div className={styles.issues}>
                {issues.length === 0 ? (
                    <MessageBar intent="success">
                        <MessageBarBody>
                            <MessageBarTitle>The schema is valid</MessageBarTitle>
                            No missing dependencies or other problems were found.
                        </MessageBarBody>
                    </MessageBar>
                ) : (
                    <Body1 className={step.lead}>
                        {errors.length} error(s) and {warnings.length} warning(s). Warnings don’t stop you from saving.
                    </Body1>
                )}
                {issues.map((issue, index) => {
                    const addable = issue.addTables?.filter((t) => known.has(t)) ?? [];
                    return (
                        <MessageBar key={`${issue.table}-${index}`} intent={issue.severity === 'error' ? 'error' : 'warning'} layout="multiline">
                            <MessageBarBody>{issue.message}</MessageBarBody>
                            {(addable.length > 0 || issue.removeField) && (
                                <MessageBarActions>
                                    {addable.length > 0 && (
                                        <Button size="small" disabled={adding} onClick={() => void builder.addTables(addable)}>
                                            Add {addable.join(', ')}
                                        </Button>
                                    )}
                                    {issue.removeField && issue.table && (
                                        <Button size="small" onClick={() => builder.removeField(issue.table!, issue.removeField!)}>
                                            Remove the column
                                        </Button>
                                    )}
                                </MessageBarActions>
                            )}
                        </MessageBar>
                    );
                })}
            </div>
            <div className={styles.saveRow}>
                <Button appearance="primary" icon={<SaveRegular />} disabled={errors.length > 0} onClick={() => void builder.save()}>
                    Save schema
                </Button>
                {onExport && (
                    <Button icon={<ArrowExportLtrRegular />} disabled={errors.length > 0} onClick={onExport}>
                        Export data
                    </Button>
                )}
                <Body1 className={step.lead}>
                    {errors.length > 0 ? 'Fix the errors to save or export.' : 'Saves data_schema.xml to the file you choose, or exports the data with this schema. Nothing is written to Dataverse.'}
                </Body1>
            </div>
            <MessageBar intent="info">
                <MessageBarBody>
                    The schema file follows the Configuration Migration Tool’s format as far as it is publicly documented. It hasn’t been checked
                    against files the CMT wrote yet.
                </MessageBarBody>
            </MessageBar>
        </>
    );
}
