import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `SettingsPanel`: its body (the tabs above the selected tab's settings) and the divider above the buttons. */
export const useSettingsPanelStyles = makeStyles({
    body: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalL,
    },
    // Fluent's Divider grows to fill its flex container; in the drawer's column it must keep its own height.
    divider: {
        flexGrow: 0,
    },
});
