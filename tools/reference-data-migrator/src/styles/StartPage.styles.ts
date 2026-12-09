import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `StartPage`: the question, the task cards (each in an animated cell) and the "how it works" strip. */
export const useStartPageStyles = makeStyles({
    root: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXL,
    },
    intro: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXS,
    },
    lead: {
        color: tokens.colorNeutralForeground3,
    },
    // Three columns on wide screens, one below about 720 px.
    grid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: tokens.spacingHorizontalL,
    },
    // The grid item the entrance animation moves; the card inside fills it.
    cell: {
        display: 'flex',
        minWidth: 0,
        '& > button': {
            flexGrow: 1,
        },
    },
});
