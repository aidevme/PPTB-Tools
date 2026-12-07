import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `SnippetToolbar`. */
export const useSnippetToolbarStyles = makeStyles({
    root: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalM,
        flexWrap: 'wrap',
    },
    search: {
        minWidth: '240px',
        flexGrow: 1,
        maxWidth: '420px',
    },
    dropdown: {
        minWidth: '170px',
    },
});
