import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `App`. */
export const useAppStyles = makeStyles({
    root: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalL,
        padding: tokens.spacingHorizontalL,
        boxSizing: 'border-box',
        minHeight: '100vh',
    },
    // The environment languages and content snippet cards.
    lists: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalL,
    },
    // The lists while the record page is open: kept mounted so their state survives.
    hidden: {
        display: 'none',
    },
});
