import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `ExportSettingsTab`: its settings, one under the other. */
export const useExportSettingsTabStyles = makeStyles({
    root: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXXL,
    },
});
