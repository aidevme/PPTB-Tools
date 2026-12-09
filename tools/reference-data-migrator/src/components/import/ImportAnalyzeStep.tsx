import { Fragment, useState } from 'react';
import {
    Badge,
    Body1,
    Button,
    MessageBar,
    MessageBarActions,
    MessageBarBody,
    MessageBarTitle,
    mergeClasses,
    Spinner,
    Subtitle2,
    Switch,
    Table,
    TableBody,
    TableCell,
    TableHeader,
    TableHeaderCell,
    TableRow,
    Tooltip,
} from '@fluentui/react-components';
import { ChevronDownRegular, ChevronRightRegular } from '@fluentui/react-icons';
import type { DataImport } from '../../hooks';
import type { ImportTablePlan } from '../../services';
import { useImportStepStyles, useSchemaStepStyles } from '../../styles';

/** Props for {@link ImportAnalyzeStep}. */
export interface ImportAnalyzeStepProps {
    importer: DataImport;
}

/** How many records the preview of one table lists. */
const PREVIEW_LIMIT = 200;

function counts(table: ImportTablePlan) {
    return {
        create: table.records.filter((r) => r.action === 'create').length,
        update: table.records.filter((r) => r.action === 'update').length,
    };
}

/**
 * The Analyze & review step. The analysis reads the target only: which tables and columns exist, whether each record
 * would be created or updated (matched by GUID, then by compare or primary name columns), and which lookups resolve.
 * The preview lists the totals, each table (expandable to its records) and the warnings, with the plug-in bypass
 * setting. **Import** (in the bottom bar) asks for a final confirmation.
 */
export function ImportAnalyzeStep({ importer }: ImportAnalyzeStepProps) {
    const styles = useImportStepStyles();
    const step = useSchemaStepStyles();
    const [expanded, setExpanded] = useState<string | null>(null);
    const { analysis, tables, analyzing, analyzingTable, analysisError } = importer;

    if (analyzing) return <Spinner label={analyzingTable ? `Analyzing ${analyzingTable}…` : 'Analyzing the target…'} />;
    if (analysisError) {
        return (
            <MessageBar intent="error" layout="multiline">
                <MessageBarBody>
                    <MessageBarTitle>The analysis failed</MessageBarTitle>
                    {analysisError}
                </MessageBarBody>
                <MessageBarActions>
                    <Button onClick={() => void importer.analyze()}>Try again</Button>
                </MessageBarActions>
            </MessageBar>
        );
    }
    if (!analysis) {
        return (
            <div className={styles.actions}>
                <Button appearance="primary" onClick={() => void importer.analyze()}>
                    Analyze
                </Button>
                <Body1 className={step.lead}>Reads the target to work out what the import would change. Nothing is written.</Body1>
            </div>
        );
    }

    const all = tables.filter((t) => !t.tableMissing).map(counts);
    const totalCreate = all.reduce((n, c) => n + c.create, 0);
    const totalUpdate = all.reduce((n, c) => n + c.update, 0);
    const bypassTables = tables.filter((t) => t.bypass && !t.tableMissing);

    return (
        <>
            <div className={styles.tiles}>
                <div className={mergeClasses(styles.tile, styles.tileCreate)}>
                    <span className={styles.tileValue}>{totalCreate.toLocaleString()}</span>
                    <Body1 className={styles.tileLabel}>to create</Body1>
                </div>
                <div className={mergeClasses(styles.tile, styles.tileUpdate)}>
                    <span className={styles.tileValue}>{totalUpdate.toLocaleString()}</span>
                    <Body1 className={styles.tileLabel}>to update</Body1>
                </div>
                <div className={styles.tile}>
                    <span className={styles.tileValue}>{tables.filter((t) => !t.tableMissing).length}</span>
                    <Body1 className={styles.tileLabel}>table(s)</Body1>
                </div>
                <div className={mergeClasses(styles.tile, styles.tileWarn)}>
                    <span className={styles.tileValue}>{analysis.warnings.length}</span>
                    <Body1 className={styles.tileLabel}>warning(s)</Body1>
                </div>
            </div>
            <div className={styles.choices}>
                <Switch
                    checked={importer.bypass}
                    disabled={bypassTables.length === 0}
                    onChange={(_, data) => importer.setBypass(data.checked)}
                    label={`Bypass custom business logic for the ${bypassTables.length} table(s) the schema marks`}
                />
                <Body1 as="p" className={styles.hint}>
                    Sends Dataverse&apos;s bypass header with each write (custom plug-ins and workflows don&apos;t run); plug-in steps aren&apos;t switched
                    off. Needs the prvBypassCustomBusinessLogic privilege, which system administrators have.
                </Body1>
            </div>
            <section className={step.panel} aria-label="Changes per table">
                <div className={step.panelHeader}>
                    <Subtitle2 as="h2" className={step.panelTitle}>
                        Changes per table
                    </Subtitle2>
                </div>
                <div className={styles.tableWrap}>
                    <Table size="small" aria-label="Changes per table">
                        <TableHeader>
                            <TableRow>
                                <TableHeaderCell className={styles.expandCell} aria-label="Expand" />
                                <TableHeaderCell>Table</TableHeaderCell>
                                <TableHeaderCell className={styles.numberCell}>Create</TableHeaderCell>
                                <TableHeaderCell className={styles.numberCell}>Update</TableHeaderCell>
                                <TableHeaderCell className={styles.numberCell}>Associations</TableHeaderCell>
                                <TableHeaderCell>Notes</TableHeaderCell>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {tables.map((t) => {
                                const c = counts(t);
                                const open = expanded === t.name;
                                return (
                                    <Fragment key={t.name}>
                                        <TableRow>
                                            <TableCell className={styles.expandCell}>
                                                {!t.tableMissing && t.records.length > 0 && (
                                                    <Button
                                                        appearance="subtle"
                                                        size="small"
                                                        icon={open ? <ChevronDownRegular /> : <ChevronRightRegular />}
                                                        aria-label={open ? `Hide the records of ${t.displayName}` : `Show the records of ${t.displayName}`}
                                                        aria-expanded={open}
                                                        onClick={() => setExpanded(open ? null : t.name)}
                                                    />
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                {t.displayName}
                                                <Body1 as="span" className={step.secondary}>
                                                    {' '}
                                                    {t.name}
                                                </Body1>
                                            </TableCell>
                                            <TableCell className={styles.numberCell}>{t.tableMissing ? '—' : c.create.toLocaleString()}</TableCell>
                                            <TableCell className={styles.numberCell}>{t.tableMissing ? '—' : c.update.toLocaleString()}</TableCell>
                                            <TableCell className={styles.numberCell}>{t.associations.reduce((n, a) => n + a.targetIds.length, 0).toLocaleString()}</TableCell>
                                            <TableCell>
                                                <span className={styles.notes}>
                                                    {t.tableMissing && (
                                                        <Badge appearance="tint" color="danger" size="small">
                                                            Not in the target: skipped
                                                        </Badge>
                                                    )}
                                                    {t.bypass && !t.tableMissing && importer.bypass && (
                                                        <Badge appearance="tint" color="informative" size="small">
                                                            Bypass
                                                        </Badge>
                                                    )}
                                                    {t.missingColumns.length > 0 && (
                                                        <Tooltip content={t.missingColumns.join(', ')} relationship="description" withArrow>
                                                            <Badge appearance="tint" color="warning" size="small">
                                                                {t.missingColumns.length} missing column(s)
                                                            </Badge>
                                                        </Tooltip>
                                                    )}
                                                    {t.unresolvedLookups > 0 && (
                                                        <Badge appearance="tint" color="warning" size="small">
                                                            {t.unresolvedLookups} unresolved lookup(s)
                                                        </Badge>
                                                    )}
                                                </span>
                                            </TableCell>
                                        </TableRow>
                                        {open &&
                                            t.records.slice(0, PREVIEW_LIMIT).map((r) => (
                                                <TableRow key={r.sourceId} className={styles.preview}>
                                                    <TableCell className={styles.expandCell} />
                                                    <TableCell>
                                                        {r.label}
                                                        <Body1 as="span" className={step.secondary}>
                                                            {' '}
                                                            {r.targetId}
                                                        </Body1>
                                                    </TableCell>
                                                    <TableCell colSpan={3}>
                                                        <Badge appearance="tint" color={r.action === 'create' ? 'success' : 'brand'} size="small">
                                                            {r.action === 'create' ? 'Create' : r.matchedBy === 'id' ? 'Update (same ID)' : 'Update (matched on columns)'}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell>
                                                        {Object.keys(r.writes.main).length + Object.keys(r.writes.lookups).length + Object.keys(r.writes.state).length} column(s)
                                                        {r.writes.unresolved.length > 0 && `, ${r.writes.unresolved.length} lookup(s) left empty`}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        {open && t.records.length > PREVIEW_LIMIT && (
                                            <TableRow className={styles.preview}>
                                                <TableCell className={styles.expandCell} />
                                                <TableCell colSpan={5}>…and {(t.records.length - PREVIEW_LIMIT).toLocaleString()} more record(s).</TableCell>
                                            </TableRow>
                                        )}
                                    </Fragment>
                                );
                            })}
                        </TableBody>
                    </Table>
                </div>
            </section>
            {analysis.warnings.length > 0 && (
                <section className={step.panel} aria-label="Warnings">
                    <div className={step.panelHeader}>
                        <Subtitle2 as="h2" className={step.panelTitle}>
                            Warnings ({analysis.warnings.length})
                        </Subtitle2>
                    </div>
                    <div className={step.panelContent}>
                        <ul className={styles.list}>
                            {analysis.warnings.map((w, i) => (
                                <li key={i}>
                                    <Body1>{w}</Body1>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>
            )}
        </>
    );
}
