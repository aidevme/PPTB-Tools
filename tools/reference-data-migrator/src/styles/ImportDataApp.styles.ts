import { makeStyles, shorthands, tokens } from '@fluentui/react-components';

/** Styles for `ImportDataApp`: the step indicator, the current step and the bottom bar. */
export const useImportDataAppStyles = makeStyles({
    body: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalL,
    },
    nav: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: tokens.spacingHorizontalM,
        paddingTop: tokens.spacingVerticalM,
        ...shorthands.borderTop(tokens.strokeWidthThin, 'solid', tokens.colorNeutralStroke2),
    },
    navText: {
        color: tokens.colorNeutralForeground3,
    },
    navButtons: {
        display: 'flex',
        gap: tokens.spacingHorizontalS,
        flexShrink: 0,
    },
});
