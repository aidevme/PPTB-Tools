import { Body1, Button, ProgressBar, Spinner, Subtitle2, Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow, Badge } from '@fluentui/react-components';
import { StopRegular } from '@fluentui/react-icons';
import type { DataImport } from '../../hooks';
import type { ImportTablePlan } from '../../services';
import { useImportStepStyles, useSchemaStepStyles } from '../../styles';

/** Props for {@link ImportProgressStep}. */
export interface ImportProgressStepProps {
    importer: DataImport;
}

function Status({ table }: { table: ImportTablePlan }) {
    switch (table.status) {
        case 'importing':
            return <Spinner size="extra-tiny" label="Importing" labelPosition="after" />;
        case 'done':
            return (
                <Badge appearance="tint" color="success">
                    Done
                </Badge>
            );
        case 'failed':
            return (
                <Badge appearance="tint" color="warning">
                    Done with errors
                </Badge>
            );
        case 'stopped':
            return (
                <Badge appearance="tint" color="warning">
                    Stopped
                </Badge>
            );
        case 'skipped':
            return (
                <Badge appearance="tint" color="subtle">
                    Skipped
                </Badge>
            );
        default:
            return (
                <Badge appearance="outline" color="subtle">
                    Waiting
                </Badge>
            );
    }
}

/**
 * The Import step: the current pass, an overall progress bar over the records, and per table the records created,
 * updated and failed. **Stop** lets the records being written finish, then stops; what was written stays written.
 */
export function ImportProgressStep({ importer }: ImportProgressStepProps) {
    const styles = useImportStepStyles();
    const step = useSchemaStepStyles();
    const { tables, pass, stopping } = importer;
    const active = tables.filter((t) => !t.tableMissing);
    const total = active.reduce((n, t) => n + t.records.length, 0);
    const done = active.reduce((n, t) => n + t.created + t.updated + t.failed, 0);
    return (
        <>
            <div className={styles.progress}>
                <Body1>{pass ?? 'Starting…'}</Body1>
                <ProgressBar value={total === 0 ? 1 : done / total} thickness="large" aria-label="Import progress" />
                <Body1 className={step.lead}>
                    {done.toLocaleString()} of {total.toLocaleString()} record(s) written
                </Body1>
            </div>
            <div className={styles.actions}>
                <Button icon={<StopRegular />} disabled={stopping} onClick={importer.stop}>
                    {stopping ? 'Stopping…' : 'Stop'}
                </Button>
                <Body1 className={step.lead}>Stop lets the records being written finish, then stops. Records already written stay written.</Body1>
            </div>
            <section className={step.panel} aria-label="Tables">
                <div className={step.panelHeader}>
                    <Subtitle2 as="h2" className={step.panelTitle}>
                        Tables
                    </Subtitle2>
                </div>
                <div className={styles.tableWrap}>
                    <Table size="small" aria-label="Import progress per table">
                        <TableHeader>
                            <TableRow>
                                <TableHeaderCell>Table</TableHeaderCell>
                                <TableHeaderCell className={styles.statusCell}>Status</TableHeaderCell>
                                <TableHeaderCell className={styles.numberCell}>Created</TableHeaderCell>
                                <TableHeaderCell className={styles.numberCell}>Updated</TableHeaderCell>
                                <TableHeaderCell className={styles.numberCell}>Failed</TableHeaderCell>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {tables.map((t) => (
                                <TableRow key={t.name}>
                                    <TableCell>{t.displayName}</TableCell>
                                    <TableCell className={styles.statusCell}>
                                        <Status table={t} />
                                    </TableCell>
                                    <TableCell className={styles.numberCell}>{t.created.toLocaleString()}</TableCell>
                                    <TableCell className={styles.numberCell}>{t.updated.toLocaleString()}</TableCell>
                                    <TableCell className={styles.numberCell}>{t.failed.toLocaleString()}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </section>
        </>
    );
}
