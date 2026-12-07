import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `SnippetTableFooter`. */
export const useSnippetTableFooterStyles = makeStyles({
    root: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: tokens.spacingHorizontalM,
        flexWrap: 'wrap',
        paddingTop: tokens.spacingVerticalXS,
    },
    summary: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
        flexWrap: 'wrap',
        color: tokens.colorNeutralForeground2,
    },
    pager: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalXS,
        flexWrap: 'wrap',
    },
    pageSize: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
        marginRight: tokens.spacingHorizontalM,
    },
    pageSizeDropdown: {
        minWidth: '80px',
    },
    pageText: {
        minWidth: '96px',
        textAlign: 'center',
    },
});
