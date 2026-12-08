import { Body1, Subtitle1 } from '@fluentui/react-components';
import { FolderOpenRegular } from '@fluentui/react-icons';
import { useSchemaStartStepStyles, useSchemaStepStyles } from '../../styles';

/** Props for {@link ExportSchemaStep}. */
export interface ExportSchemaStepProps {
    onOpen: () => void;
}

/** The first Export data step: open the schema that describes what to export. */
export function ExportSchemaStep({ onOpen }: ExportSchemaStepProps) {
    const styles = useSchemaStartStepStyles();
    const step = useSchemaStepStyles();
    return (
        <>
            <div className={step.intro}>
                <Subtitle1 as="h2">Which schema do you want to export?</Subtitle1>
                <Body1 className={step.lead}>
                    The schema lists the tables and columns to export. You can also export straight from the last step of Create schema.
                </Body1>
            </div>
            <div className={styles.grid}>
                <button type="button" className={styles.choice} onClick={onOpen}>
                    <span className={styles.icon} aria-hidden="true">
                        <FolderOpenRegular />
                    </span>
                    <span className={styles.text}>
                        <Subtitle1>Open schema file</Subtitle1>
                        <Body1 className={styles.description}>Choose a data_schema.xml file saved by this tool or the Configuration Migration tool.</Body1>
                    </span>
                </button>
            </div>
        </>
    );
}
