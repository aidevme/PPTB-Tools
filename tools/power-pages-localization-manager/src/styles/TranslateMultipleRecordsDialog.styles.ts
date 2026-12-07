import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `TranslateMultipleRecordsDialog`. */
export const useTranslateMultipleRecordsDialogStyles = makeStyles({
    // The dialog: wide enough for the source and translation editors, never wider than the window.
    surface: {
        width: 'min(1040px, calc(100vw - 48px))',
        maxWidth: 'min(1040px, calc(100vw - 48px))',
    },
    // The title and actions stay put; the content scrolls when it doesn't fit.
    dialogBody: {
        maxHeight: 'calc(100vh - 96px)',
    },
    content: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalM,
        overflowY: 'auto',
    },
    // The target language picker and the summary beside it.
    toolbar: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'flex-end',
        gap: tokens.spacingHorizontalL,
    },
    targetField: {
        width: '420px',
        maxWidth: '100%',
    },
    summary: {
        color: tokens.colorNeutralForeground2,
        paddingBottom: tokens.spacingVerticalXS,
    },
    // One card per snippet, stacked.
    cards: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalL,
    },
    card: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalM,
        minWidth: 0,
    },
    // The card icon in a brand-tinted circle, like the Translate dialog's cards.
    cardIcon: {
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
    cardTitle: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
        overflowWrap: 'anywhere',
    },
    // Table View.
    table: {
        tableLayout: 'fixed',
    },
    nameColumn: {
        width: '24%',
    },
    languageColumn: {
        width: '18%',
    },
    cellStack: {
        display: 'flex',
        flexDirection: 'column',
        paddingTop: tokens.spacingVerticalXS,
        paddingBottom: tokens.spacingVerticalXS,
        minWidth: 0,
    },
    wrap: {
        overflowWrap: 'anywhere',
    },
    // The source, up to three lines (the full text in the tooltip).
    sourceText: {
        display: '-webkit-box',
        WebkitLineClamp: 3,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden',
        overflowWrap: 'anywhere',
        whiteSpace: 'pre-wrap',
    },
    translation: {
        width: '100%',
        marginTop: tokens.spacingVerticalXS,
        marginBottom: tokens.spacingVerticalXS,
    },
    code: {
        fontFamily: tokens.fontFamilyMonospace,
    },
    hint: {
        color: tokens.colorNeutralForeground3,
    },
});
