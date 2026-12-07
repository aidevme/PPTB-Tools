import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `ContentSnippetTranslations`, the Translations section of the content snippet record page. */
export const useContentSnippetTranslationsStyles = makeStyles({
    card: {
        gap: tokens.spacingVerticalM,
    },
    // The translate icon in a brand-tinted circle, like the section cards on the main page.
    headerIcon: {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '32px',
        height: '32px',
        borderRadius: tokens.borderRadiusCircular,
        backgroundColor: tokens.colorBrandBackground2,
        color: tokens.colorBrandForeground2,
        fontSize: '18px',
    },
    titleRow: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
        flexWrap: 'wrap',
    },
    hint: {
        color: tokens.colorNeutralForeground3,
    },
    wrapper: {
        overflowX: 'auto',
        border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
        borderRadius: tokens.borderRadiusMedium,
    },
    // Below this width the wrapper scrolls sideways.
    table: {
        minWidth: '640px',
        tableLayout: 'fixed',
    },
    headerCell: {
        fontWeight: tokens.fontWeightSemibold,
    },
    languageColumn: {
        width: '240px',
    },
    statusColumn: {
        width: '130px',
    },
    actionColumn: {
        width: '130px',
    },
    actionCell: {
        textAlign: 'right',
    },
    // The open record's own row.
    currentRow: {
        backgroundColor: tokens.colorBrandBackground2,
        ':hover': {
            backgroundColor: tokens.colorBrandBackground2Hover,
        },
    },
    language: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
        minWidth: 0,
    },
    ellipsis: {
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
    },
    globe: {
        flexShrink: 0,
        fontSize: '20px',
        color: tokens.colorBrandForeground1,
    },
    // Read by screen readers only.
    visuallyHidden: {
        position: 'absolute',
        width: '1px',
        height: '1px',
        margin: '-1px',
        overflow: 'hidden',
        clip: 'rect(0 0 0 0)',
        whiteSpace: 'nowrap',
    },
});
