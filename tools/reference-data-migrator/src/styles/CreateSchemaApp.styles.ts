import { makeStyles, shorthands, tokens } from '@fluentui/react-components';

/** Styles for `CreateSchemaApp`: the step indicator, the current step and the Previous / Next bar. */
export const useCreateSchemaAppStyles = makeStyles({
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
    file: {
        color: tokens.colorNeutralForeground3,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
    },
    navButtons: {
        display: 'flex',
        gap: tokens.spacingHorizontalS,
        flexShrink: 0,
    },
});
