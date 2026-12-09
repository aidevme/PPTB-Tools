import { Body1, Radio, RadioGroup, Subtitle1 } from '@fluentui/react-components';
import type { DataImport } from '../../hooks';
import type { ImportTarget } from '../../services';
import { useImportStepStyles, useSchemaStepStyles } from '../../styles';
import type { ToolConnections } from '../../types';

/** Props for {@link ImportTargetStep}. */
export interface ImportTargetStepProps {
    importer: DataImport;
    connections: ToolConnections;
}

/**
 * The Target step: the environment the data is imported into. With two connections the user chooses (the secondary,
 * PPTB's target slot, is selected first); with one, it's the only choice.
 */
export function ImportTargetStep({ importer, connections }: ImportTargetStepProps) {
    const styles = useImportStepStyles();
    const step = useSchemaStepStyles();
    return (
        <>
            <div className={step.intro}>
                <Subtitle1 as="h2">Where do you want to import the data?</Subtitle1>
                <Body1 className={step.lead}>The records are created and updated in this environment after you review and confirm the import.</Body1>
            </div>
            <RadioGroup value={importer.target} onChange={(_, data) => importer.setTarget(data.value as ImportTarget)} aria-label="Target environment">
                <div className={styles.choices}>
                    {connections.secondary && (
                        <div>
                            <Radio value="secondary" label={`${connections.secondary.name} (target connection)`} disabled={importer.running} />
                            <Body1 as="p" className={styles.hint}>
                                {connections.secondary.url}
                            </Body1>
                        </div>
                    )}
                    {connections.primary && (
                        <div>
                            <Radio value="primary" label={`${connections.primary.name} (${connections.secondary ? 'source connection' : 'the connected environment'})`} disabled={importer.running} />
                            <Body1 as="p" className={styles.hint}>
                                {connections.primary.url}
                            </Body1>
                        </div>
                    )}
                </div>
            </RadioGroup>
            {!connections.secondary && (
                <Body1 className={step.lead}>To import into another environment, open the tool in PPTB with a second (target) connection, or switch the connection.</Body1>
            )}
        </>
    );
}
