import { Body1, Radio, RadioGroup, Subtitle1 } from '@fluentui/react-components';
import type { UserMode } from '../../core';
import type { DataImport } from '../../hooks';
import { useImportStepStyles, useSchemaStepStyles } from '../../styles';
import { infoLabel } from '../shared/infoLabel';

/** Props for {@link ImportUsersStep}. */
export interface ImportUsersStepProps {
    importer: DataImport;
}

/**
 * The Users step, shown when the file has owners or lookups to users or teams: map every user to the user running
 * the import, or keep the users from the file where the target has them. Each choice explains itself in an info
 * button.
 */
export function ImportUsersStep({ importer }: ImportUsersStepProps) {
    const styles = useImportStepStyles();
    const step = useSchemaStepStyles();
    return (
        <>
            <div className={step.intro}>
                <Subtitle1 as="h2">How should users be mapped?</Subtitle1>
                <Body1 className={step.lead}>The data refers to {importer.userCount} user(s) or team(s), as record owners or in lookups.</Body1>
            </div>
            <RadioGroup value={importer.userMode} onChange={(_, data) => importer.setUserMode(data.value as UserMode)} aria-label="User mapping">
                <div className={styles.choices}>
                    <Radio
                        value="me"
                        label={infoLabel(
                            'Map every user to me (recommended)',
                            'Owners and user lookups are set to the user running the import, as the Configuration Migration tool does without a user map.',
                        )}
                    />
                    <Radio
                        value="keep"
                        label={infoLabel(
                            'Keep the users from the file',
                            'Users and teams that exist in the target with the same ID are kept; the others are mapped to you. Use this when both environments share users, for example copies of the same environment.',
                        )}
                    />
                </div>
            </RadioGroup>
        </>
    );
}
