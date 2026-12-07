import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `DeleteSnippetsDialog`. */
export const useDeleteSnippetsDialogStyles = makeStyles({
    body: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalM,
    },
    // The records to delete, scrollable when the list is long.
    list: {
        margin: 0,
        padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalM}`,
        maxHeight: '240px',
        overflowY: 'auto',
        listStyleType: 'none',
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXS,
        backgroundColor: tokens.colorNeutralBackground3,
        borderRadius: tokens.borderRadiusMedium,
    },
    item: {
        display: 'flex',
        justifyContent: 'space-between',
        gap: tokens.spacingHorizontalM,
    },
    name: {
        fontFamily: tokens.fontFamilyMonospace,
        overflowWrap: 'anywhere',
    },
    language: {
        flexShrink: 0,
        color: tokens.colorNeutralForeground3,
    },
});
