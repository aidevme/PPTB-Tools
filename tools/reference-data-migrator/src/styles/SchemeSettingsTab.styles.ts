import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `SchemeSettingsTab`: its settings, one under the other. */
export const useSchemeSettingsTabStyles = makeStyles({
    root: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXXL,
    },
});
