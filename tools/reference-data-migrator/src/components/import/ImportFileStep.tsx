import { Body1, Subtitle1, Subtitle2, Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from '@fluentui/react-components';
import { FolderOpenRegular } from '@fluentui/react-icons';
import type { DataImport } from '../../hooks';
import { useImportStepStyles, useSchemaStartStepStyles, useSchemaStepStyles } from '../../styles';

/** Props for {@link ImportFileStep}. */
export interface ImportFileStepProps {
    importer: DataImport;
}

/**
 * The first Import data step: open a data package (the `.zip` Export data or the Configuration Migration tool writes).
 * Once one is open, its tables are listed with their record and association counts.
 */
export function ImportFileStep({ importer }: ImportFileStepProps) {
    const choice = useSchemaStartStepStyles();
    const step = useSchemaStepStyles();
    const styles = useImportStepStyles();
    const { pkg, running } = importer;
    return (
        <>
            <div className={step.intro}>
                <Subtitle1 as="h2">Which data do you want to import?</Subtitle1>
                <Body1 className={step.lead}>Opening a file only reads it. Nothing is written until you review and confirm the import.</Body1>
            </div>
            <div className={choice.grid}>
                <button type="button" className={choice.choice} disabled={running} onClick={() => void importer.openFile()}>
                    <span className={choice.icon} aria-hidden="true">
                        <FolderOpenRegular />
                    </span>
                    <span className={choice.text}>
                        <Subtitle1>Open data package</Subtitle1>
                        <Body1 className={choice.description}>Choose a .zip with data.xml and data_schema.xml, saved by Export data or the Configuration Migration tool.</Body1>
                    </span>
                </button>
            </div>
            {pkg && (
                <section className={step.panel} aria-label="Data in the package">
                    <div className={step.panelHeader}>
                        <Subtitle2 as="h2" className={step.panelTitle}>
                            {pkg.source}
                        </Subtitle2>
                    </div>
                    <div className={styles.tableWrap}>
                        <Table size="small" aria-label="Tables in the package">
                            <TableHeader>
                                <TableRow>
                                    <TableHeaderCell>Table</TableHeaderCell>
                                    <TableHeaderCell className={styles.numberCell}>Records</TableHeaderCell>
                                    <TableHeaderCell className={styles.numberCell}>Associations</TableHeaderCell>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {pkg.entities.map((e) => (
                                    <TableRow key={e.name}>
                                        <TableCell>
                                            {e.displayName}
                                            <Body1 as="span" className={step.secondary}>
                                                {' '}
                                                {e.name}
                                            </Body1>
                                        </TableCell>
                                        <TableCell className={styles.numberCell}>{e.records.length.toLocaleString()}</TableCell>
                                        <TableCell className={styles.numberCell}>{e.associations.reduce((n, a) => n + a.targetIds.length, 0).toLocaleString()}</TableCell>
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
