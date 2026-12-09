import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `ImportSnippetsDialog`. */
export const useImportSnippetsDialogStyles = makeStyles({
    body: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalM,
    },
    section: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXS,
    },
    // The rows of one section, scrollable when the list is long.
    list: {
        margin: 0,
        padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalM}`,
        maxHeight: '200px',
        overflowY: 'auto',
        listStyleType: 'none',
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXS,
        backgroundColor: tokens.colorNeutralBackground3,
        borderRadius: tokens.borderRadiusMedium,
    },
    // The updates, each expandable to its before/after values.
    updates: {
        maxHeight: '280px',
        overflowY: 'auto',
        backgroundColor: tokens.colorNeutralBackground3,
        borderRadius: tokens.borderRadiusMedium,
    },
    item: {
        display: 'flex',
        justifyContent: 'space-between',
        gap: tokens.spacingHorizontalM,
    },
    updateHeader: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'baseline',
        columnGap: tokens.spacingHorizontalS,
    },
    name: {
        fontFamily: tokens.fontFamilyMonospace,
        overflowWrap: 'anywhere',
    },
    meta: {
        flexShrink: 0,
        color: tokens.colorNeutralForeground3,
    },
    issue: {
        display: 'flex',
        flexDirection: 'column',
    },
    changes: {
        paddingBottom: tokens.spacingVerticalS,
    },
});
