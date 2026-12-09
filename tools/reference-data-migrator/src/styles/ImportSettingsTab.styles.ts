import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `ImportSettingsTab`: its settings, one under the other. */
export const useImportSettingsTabStyles = makeStyles({
    root: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXXL,
    },
});
