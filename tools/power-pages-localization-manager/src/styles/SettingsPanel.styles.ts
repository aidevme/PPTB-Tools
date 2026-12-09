import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `SettingsPanel`. */
export const useSettingsPanelStyles = makeStyles({
    body: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXL,
    },
    // The content of the selected tab.
    panel: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXL,
    },
});
