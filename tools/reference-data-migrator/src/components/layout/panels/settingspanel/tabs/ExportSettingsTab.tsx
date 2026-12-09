import { Text } from '@fluentui/react-components';
import { useExportSettingsTabStyles } from '../../../../../styles';

/** Props for {@link ExportSettingsTab}. */
export interface ExportSettingsTabProps {
    /** The id of the `Tab` that shows this panel, for `aria-labelledby`. */
    tabId: string;
}

/**
 * The **Export** tab of the Settings panel, for the settings of Export data. It has no settings yet, so it only says
 * so.
 */
export function ExportSettingsTab({ tabId }: ExportSettingsTabProps) {
    const styles = useExportSettingsTabStyles();
    return (
        <div role="tabpanel" aria-labelledby={tabId} className={styles.root}>
            <Text>There are no export settings yet.</Text>
        </div>
    );
}
