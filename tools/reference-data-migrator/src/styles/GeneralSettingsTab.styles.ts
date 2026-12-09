import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `GeneralSettingsTab`: its settings, one under the other. */
export const useGeneralSettingsTabStyles = makeStyles({
    root: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXXL,
    },
});
