import { Badge, Body1, Spinner, Subtitle2, Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow, Tooltip } from '@fluentui/react-components';
import type { DataExport } from '../../hooks';
import { useExportStepStyles, useSchemaStepStyles } from '../../styles';

/** Props for {@link ExportReviewStep}. */
export interface ExportReviewStepProps {
    exporter: DataExport;
    /** The source environment's name. */
    environment: string | null;
}

function formatCount(count: number | null | undefined): string {
    if (count === undefined) return '…';
    if (count === null) return '50,000+';
    return count.toLocaleString();
}

/**
 * The Review step: the source environment and the schema's tables, each with its columns, filter, relationships and
 * estimated record count, and what will be skipped (columns that no longer exist or can't be exported yet, tables
 * missing from the environment).
 */
export function ExportReviewStep({ exporter, environment }: ExportReviewStepProps) {
    const styles = useExportStepStyles();
    const step = useSchemaStepStyles();
    const { tables, schemaSource, reviewing } = exporter;
    const counted = tables.filter((t) => typeof t.count === 'number').reduce((n, t) => n + (t.count ?? 0), 0);

    return (
        <>
            <div className={styles.meta}>
                <span>
                    Source: <span className={styles.metaValue}>{environment ?? 'Not connected'}</span>
                </span>
                <span>
                    Schema: <span className={styles.metaValue}>{schemaSource}</span>
                </span>
                <span>
                    Estimated records: <span className={styles.metaValue}>{reviewing ? 'counting…' : counted.toLocaleString()}</span>
                </span>
            </div>
            <section className={step.panel} aria-label="Tables to export">
                <div className={step.panelHeader}>
                    <Subtitle2 as="h2" className={step.panelTitle}>
                        Tables to export
                    </Subtitle2>
                    {reviewing && <Spinner size="tiny" label="Checking the tables…" />}
                    <Badge appearance="filled" color="brand">
                        {tables.length}
                    </Badge>
                </div>
                <div className={styles.tableWrap}>
                    <Table size="small" aria-label="Tables to export">
                        <TableHeader>
                            <TableRow>
                                <TableHeaderCell>Table</TableHeaderCell>
                                <TableHeaderCell className={styles.numberCell}>Columns</TableHeaderCell>
                                <TableHeaderCell className={styles.numberCell}>Relationships</TableHeaderCell>
                                <TableHeaderCell className={styles.numberCell}>Records</TableHeaderCell>
                                <TableHeaderCell>Notes</TableHeaderCell>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {tables.map((t) => (
                                <TableRow key={t.name}>
                                    <TableCell>
                                        {t.displayName}
                                        <Body1 as="span" className={step.secondary}>
                                            {' '}
                                            {t.name}
                                        </Body1>
                                    </TableCell>
                                    <TableCell className={styles.numberCell}>{t.checking ? '…' : t.fieldCount}</TableCell>
                                    <TableCell className={styles.numberCell}>{t.relationshipCount}</TableCell>
                                    <TableCell className={styles.numberCell}>
                                        {t.count === null && !t.tableMissing ? (
                                            <Tooltip content="Dataverse counts up to 50,000 records; this table has more, or couldn't be counted." relationship="description" withArrow>
                                                <span>{formatCount(t.count)}</span>
                                            </Tooltip>
                                        ) : t.tableMissing ? (
                                            '—'
                                        ) : (
                                            formatCount(t.count)
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <span className={styles.notes}>
                                            {t.hasFilter && (
                                                <Badge appearance="tint" color="informative" size="small">
                                                    Filtered
                                                </Badge>
                                            )}
                                            {t.tableMissing && (
                                                <Badge appearance="tint" color="danger" size="small">
                                                    Table not found: skipped
                                                </Badge>
                                            )}
                                            {t.missingFields.length > 0 && (
                                                <Tooltip content={t.missingFields.join(', ')} relationship="description" withArrow>
                                                    <Badge appearance="tint" color="warning" size="small">
                                                        {t.missingFields.length} missing column(s)
                                                    </Badge>
                                                </Tooltip>
                                            )}
                                            {t.unexportedFields.length > 0 && (
                                                <Tooltip content={`Not exported yet: ${t.unexportedFields.join(', ')}`} relationship="description" withArrow>
                                                    <Badge appearance="tint" color="warning" size="small">
                                                        {t.unexportedFields.length} skipped column(s)
                                                    </Badge>
                                                </Tooltip>
                                            )}
                                        </span>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </section>
        </>
    );
}
