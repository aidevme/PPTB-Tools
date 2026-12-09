import type { ElementType } from 'react';
import { Checkbox, InfoLabel, type LabelProps } from '@fluentui/react-components';
import { useGeneralSettingsTabStyles } from '../../../../../styles';

/** The settings on the **General** tab. */
export interface GeneralSettings {
    /** Whether the Tables step in Create schema starts with its solution list filtered to solutions with tables. */
    onlySolutionsWithTables: boolean;
}

/** Props for {@link GeneralSettingsTab}. */
export interface GeneralSettingsTabProps {
    /** The id of the `Tab` that shows this panel, for `aria-labelledby`. */
    tabId: string;
    /** The values shown, including changes that aren't saved yet. */
    values: GeneralSettings;
    /** Called with the changed setting when one changes; the Settings panel saves it on **Save**. */
    onChange: (change: Partial<GeneralSettings>) => void;
}

/**
 * The **General** tab of the Settings panel. It only shows and edits the values; the panel keeps them and saves them:
 *
 * - **Show only solution(s) that contain table(s)** (off by default): whether the Tables step in Create schema starts
 *   with its solution list filtered to solutions that contain tables.
 */
export function GeneralSettingsTab({ tabId, values, onChange }: GeneralSettingsTabProps) {
    const styles = useGeneralSettingsTabStyles();
    return (
        <div role="tabpanel" aria-labelledby={tabId} className={styles.root}>
            <Checkbox
                checked={values.onlySolutionsWithTables}
                onChange={(_, data) => onChange({ onlySolutionsWithTables: data.checked === true })}
                label={{
                    // The info button sits next to the checkbox's label, not inside it, so it doesn't toggle the checkbox.
                    children: (_: ElementType, labelProps: LabelProps) => (
                        <InfoLabel
                            {...labelProps}
                            info="In Create schema, the Tables step lists only the solutions that contain at least one table. You can still turn it off on the step."
                        >
                            Show only solution(s) that contain table(s)
                        </InfoLabel>
                    ),
                }}
            />
        </div>
    );
}
