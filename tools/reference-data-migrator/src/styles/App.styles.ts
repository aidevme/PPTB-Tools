import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `App`: the page frame below the header. */
export const useAppStyles = makeStyles({
    root: {
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
    },
    content: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalL,
        width: '100%',
        maxWidth: '1200px',
        margin: '0 auto',
        padding: `${tokens.spacingVerticalXL} ${tokens.spacingHorizontalXXL}`,
        boxSizing: 'border-box',
    },
});
