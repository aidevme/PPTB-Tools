import { Body1, Button, MessageBar, MessageBarBody, MessageBarTitle, Subtitle2 } from '@fluentui/react-components';
import { ArrowImportRegular, ArrowResetRegular, SaveRegular } from '@fluentui/react-icons';
import type { DataExport } from '../../hooks';
import { useExportStepStyles, useSchemaStepStyles } from '../../styles';

/** Props for {@link ExportResultStep}. */
export interface ExportResultStepProps {
    exporter: DataExport;
    /** Starts over with another schema. */
    onExportAnother: () => void;
    /** Opens Import data with this package; the button is hidden when not given. */
    onImport?: () => void;
}

/**
 * The Result step: the records exported, where the package was saved (or **Save package** when it wasn't), and the
 * warnings, for example columns that were skipped. **Import this package** opens Import data with it.
 */
export function ExportResultStep({ exporter, onExportAnother, onImport }: ExportResultStepProps) {
    const styles = useExportStepStyles();
    const step = useSchemaStepStyles();
    const { result, tables, saving } = exporter;
    if (!result) return null;
    const failed = tables.filter((t) => t.status === 'failed').length;
    const intent = failed > 0 || result.stopped ? 'warning' : 'success';
    const title = result.stopped ? 'Export stopped' : failed > 0 ? 'Export finished with errors' : 'Export finished';

    return (
        <>
            <MessageBar intent={intent} layout="multiline">
                <MessageBarBody>
                    <MessageBarTitle>{title}</MessageBarTitle>
                    {result.totalRecords.toLocaleString()} record(s) from {tables.filter((t) => t.status === 'done' || t.status === 'stopped').length} table(s).{' '}
                    {result.path ? `Saved to ${result.path}.` : 'The package isn’t saved yet.'}
                </MessageBarBody>
            </MessageBar>
            <div className={styles.actions}>
                <Button appearance={result.path ? 'secondary' : 'primary'} icon={<SaveRegular />} disabled={saving} onClick={() => void exporter.savePackage()}>
                    {result.path ? 'Save a copy' : 'Save package'}
                </Button>
                {onImport && (
                    <Button icon={<ArrowImportRegular />} onClick={onImport}>
                        Import this package
                    </Button>
                )}
                <Button icon={<ArrowResetRegular />} onClick={onExportAnother}>
                    Export another schema
                </Button>
                <Body1 className={step.lead}>The package holds data.xml, data_schema.xml and [Content_Types].xml.</Body1>
            </div>
            {result.warnings.length > 0 && (
                <section className={step.panel} aria-label="Warnings">
                    <div className={step.panelHeader}>
                        <Subtitle2 as="h2" className={step.panelTitle}>
                            Warnings ({result.warnings.length})
                        </Subtitle2>
                    </div>
                    <div className={step.panelContent}>
                        <ul className={styles.warnings}>
                            {result.warnings.map((warning, index) => (
                                <li key={index}>
                                    <Body1>{warning}</Body1>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>
            )}
            <MessageBar intent="info">
                <MessageBarBody>
                    The data file follows the Configuration Migration Tool’s format as far as it is publicly documented. It hasn’t been checked against
                    files the CMT wrote yet.
                </MessageBarBody>
            </MessageBar>
        </>
    );
}
