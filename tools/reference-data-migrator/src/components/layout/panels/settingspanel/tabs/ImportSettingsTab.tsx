import { Field, Radio, RadioGroup } from '@fluentui/react-components';
import type { ImportSettings } from '../../../../../config';
import type { UserMode } from '../../../../../core';
import { useImportSettingsTabStyles } from '../../../../../styles';
import { infoLabel } from '../../../../shared/infoLabel';

/** Props for {@link ImportSettingsTab}. */
export interface ImportSettingsTabProps {
    /** The id of the `Tab` that shows this panel, for `aria-labelledby`. */
    tabId: string;
    /** The values shown, including changes that aren't saved yet. */
    values: ImportSettings;
    /** Called with the changed setting when one changes; the Settings panel saves it on **Save**. */
    onChange: (change: Partial<ImportSettings>) => void;
}

/**
 * The **Import** tab of the Settings panel. It only shows and edits the values ({@link ImportSettings}); the panel
 * keeps the draft and saves it:
 *
 * - **How should users be mapped?** (**Map every user to me** by default): the choice the Users step in Import data
 *   starts with. The step still lets the user pick the other one for a single import.
 *
 * Each label explains itself in an info button.
 */
export function ImportSettingsTab({ tabId, values, onChange }: ImportSettingsTabProps) {
    const styles = useImportSettingsTabStyles();
    return (
        <div role="tabpanel" aria-labelledby={tabId} className={styles.root}>
            <Field label={infoLabel('How should users be mapped?', 'The choice the Users step in Import data starts with. You can still change it there.')}>
                <RadioGroup value={values.userMode} onChange={(_, data) => onChange({ userMode: data.value as UserMode })}>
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
                </RadioGroup>
            </Field>
        </div>
    );
}
