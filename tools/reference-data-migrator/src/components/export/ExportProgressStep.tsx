import {
    Badge,
    Body1,
    Button,
    Field,
    ProgressBar,
    Spinner,
    Subtitle2,
    Table,
    TableBody,
    TableCell,
    TableHeader,
    TableHeaderCell,
    TableRow,
} from '@fluentui/react-components';
import { StopRegular } from '@fluentui/react-icons';
import type { DataExport, ExportTableStatus } from '../../hooks';
import { useExportStepStyles, useSchemaStepStyles } from '../../styles';

/** Props for {@link ExportProgressStep}. */
export interface ExportProgressStepProps {
    exporter: DataExport;
}

const STATUS: Record<ExportTableStatus, { label: string; color: 'informative' | 'brand' | 'success' | 'danger' | 'warning' | 'subtle' }> = {
    waiting: { label: 'Waiting', color: 'subtle' },
    exporting: { label: 'Exporting', color: 'brand' },
    done: { label: 'Done', color: 'success' },
    failed: { label: 'Failed', color: 'danger' },
    stopped: { label: 'Stopped', color: 'warning' },
    skipped: { label: 'Skipped', color: 'warning' },
};

/**
 * The Export step: an overall progress bar and each table with its status (waiting, exporting, done, failed, stopped)
 * and the records read so far. **Stop** finishes the current page, then stops; what was read can still be saved.
 */
export function ExportProgressStep({ exporter }: ExportProgressStepProps) {
    const styles = useExportStepStyles();
    const step = useSchemaStepStyles();
    const { tables, running, stopping } = exporter;
    const finished = tables.filter((t) => t.status !== 'waiting' && t.status !== 'exporting').length;

    return (
        <>
            <div className={styles.progress}>
                <Field
                    label="Exporting"
                    validationState="none"
                    validationMessage={`${finished} of ${tables.length} table(s) finished · ${tables.reduce((n, t) => n + t.read, 0).toLocaleString()} record(s) read`}
                >
                    <ProgressBar value={tables.length === 0 ? 0 : finished / tables.length} thickness="large" />
                </Field>
            </div>
            <div className={styles.actions}>
                <Button icon={<StopRegular />} disabled={!running || stopping} onClick={exporter.stop}>
                    {stopping ? 'Stopping…' : 'Stop'}
                </Button>
                <Body1 className={step.lead}>Stop finishes the current page of records, then stops. What was read can still be saved.</Body1>
            </div>
            <section className={step.panel} aria-label="Export progress">
                <div className={step.panelHeader}>
                    <Subtitle2 as="h2" className={step.panelTitle}>
                        Tables
                    </Subtitle2>
                </div>
                <div className={styles.tableWrap}>
                    <Table size="small" aria-label="Export progress">
                        <TableHeader>
                            <TableRow>
                                <TableHeaderCell>Table</TableHeaderCell>
                                <TableHeaderCell className={styles.statusCell}>Status</TableHeaderCell>
                                <TableHeaderCell className={styles.numberCell}>Records</TableHeaderCell>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {tables.map((t) => (
                                <TableRow key={t.name}>
                                    <TableCell>{t.displayName}</TableCell>
                                    <TableCell className={styles.statusCell}>
                                        {t.status === 'exporting' ? (
                                            <Spinner size="extra-tiny" label="Exporting" labelPosition="after" />
                                        ) : (
                                            <Badge appearance="tint" color={STATUS[t.status].color}>
                                                {STATUS[t.status].label}
                                            </Badge>
                                        )}
                                    </TableCell>
                                    <TableCell className={styles.numberCell}>{t.read.toLocaleString()}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </section>
        </>
    );
}
