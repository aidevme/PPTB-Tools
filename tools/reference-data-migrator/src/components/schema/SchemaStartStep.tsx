import { Body1, Subtitle1 } from '@fluentui/react-components';
import { DocumentAddRegular, FolderOpenRegular } from '@fluentui/react-icons';
import { useSchemaStartStepStyles, useSchemaStepStyles } from '../../styles';

/** Props for {@link SchemaStartStep}. */
export interface SchemaStartStepProps {
    onNew: () => void;
    onLoad: () => void;
}

/** The first Create schema step: start a new schema, or load a schema file to change it. */
export function SchemaStartStep({ onNew, onLoad }: SchemaStartStepProps) {
    const styles = useSchemaStartStepStyles();
    const step = useSchemaStepStyles();
    return (
        <>
            <div className={step.intro}>
                <Subtitle1 as="h2">How do you want to start?</Subtitle1>
                <Body1 className={step.lead}>A schema lists the tables and columns to export, and how the import matches records.</Body1>
            </div>
            <div className={styles.grid}>
                <button type="button" className={styles.choice} onClick={onNew}>
                    <span className={styles.icon} aria-hidden="true">
                        <DocumentAddRegular />
                    </span>
                    <span className={styles.text}>
                        <Subtitle1>New schema</Subtitle1>
                        <Body1 className={styles.description}>Pick tables from the source environment, optionally from one solution.</Body1>
                    </span>
                </button>
                <button type="button" className={styles.choice} onClick={onLoad}>
                    <span className={styles.icon} aria-hidden="true">
                        <FolderOpenRegular />
                    </span>
                    <span className={styles.text}>
                        <Subtitle1>Load schema</Subtitle1>
                        <Body1 className={styles.description}>Open a data_schema.xml file to review or change it.</Body1>
                    </span>
                </button>
            </div>
        </>
    );
}
