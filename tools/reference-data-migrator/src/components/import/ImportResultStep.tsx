import { Body1, Button, MessageBar, MessageBarBody, MessageBarTitle, Subtitle2, Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from '@fluentui/react-components';
import { ArrowResetRegular, DocumentArrowDownRegular } from '@fluentui/react-icons';
import type { DataImport } from '../../hooks';
import { useImportStepStyles, useSchemaStepStyles } from '../../styles';

/** Props for {@link ImportResultStep}. */
export interface ImportResultStepProps {
    importer: DataImport;
    /** The target environment's name. */
    environment: string | null;
    /** Starts over with another file. */
    onImportAnother: () => void;
}

/**
 * The Result step: the totals, the writes that failed with the Dataverse error, **Download log** (the import detail
 * log, one line per write) and **Import another file**.
 */
export function ImportResultStep({ importer, environment, onImportAnother }: ImportResultStepProps) {
    const styles = useImportStepStyles();
    const step = useSchemaStepStyles();
    const { result } = importer;
    if (!result) return null;
    const intent = result.stopped || result.failed > 0 ? 'warning' : 'success';
    const title = result.stopped ? 'Import stopped' : result.failed > 0 ? 'Import finished with errors' : 'Import finished';
    return (
        <>
            <MessageBar intent={intent} layout="multiline">
                <MessageBarBody>
                    <MessageBarTitle>{title}</MessageBarTitle>
                    In {environment ?? 'the target'}: {result.created.toLocaleString()} created, {result.updated.toLocaleString()} updated,{' '}
                    {result.associated.toLocaleString()} association(s), {result.failed.toLocaleString()} failed write(s).
                    {result.stopped && ' Records written before you stopped stay written.'}
                </MessageBarBody>
            </MessageBar>
            <div className={styles.actions}>
                <Button icon={<DocumentArrowDownRegular />} onClick={() => void importer.downloadLog()}>
                    Download log
                </Button>
                <Button icon={<ArrowResetRegular />} onClick={onImportAnother}>
                    Import another file
                </Button>
            </div>
            {result.failures.length > 0 && (
                <section className={step.panel} aria-label="Failed writes">
                    <div className={step.panelHeader}>
                        <Subtitle2 as="h2" className={step.panelTitle}>
                            Failed writes ({result.failures.length})
                        </Subtitle2>
                    </div>
                    <div className={styles.tableWrap}>
                        <Table size="small" aria-label="Failed writes">
                            <TableHeader>
                                <TableRow>
                                    <TableHeaderCell>Table</TableHeaderCell>
                                    <TableHeaderCell>Record</TableHeaderCell>
                                    <TableHeaderCell>Pass</TableHeaderCell>
                                    <TableHeaderCell>Error</TableHeaderCell>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {result.failures.map((f, i) => (
                                    <TableRow key={i}>
                                        <TableCell>{f.table}</TableCell>
                                        <TableCell>
                                            {f.label}
                                            <Body1 as="span" className={step.secondary}>
                                                {' '}
                                                {f.recordId}
                                            </Body1>
                                        </TableCell>
                                        <TableCell>{f.pass}</TableCell>
                                        <TableCell className={styles.error}>{f.message}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </section>
            )}
        </>
    );
}
