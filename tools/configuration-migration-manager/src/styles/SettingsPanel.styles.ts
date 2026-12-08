import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `SettingsPanel`: its body, which lays the settings out one under the other. */
export const useSettingsPanelStyles = makeStyles({
    body: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXXL,
    },
});
