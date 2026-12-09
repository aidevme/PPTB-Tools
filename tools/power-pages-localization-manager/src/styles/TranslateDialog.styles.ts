import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `TranslateDialog`. */
export const useTranslateDialogStyles = makeStyles({
    // The dialog: wide enough for the source and translation editors, never wider than the window.
    surface: {
        width: 'min(960px, calc(100vw - 48px))',
        maxWidth: 'min(960px, calc(100vw - 48px))',
    },
    // The title and actions stay put; the content scrolls when it doesn't fit.
    dialogBody: {
        maxHeight: 'calc(100vh - 96px)',
    },
    content: {
        overflowY: 'auto',
    },
    title: {
        overflowWrap: 'anywhere',
    },
    // The Source card, then the Target card below it.
    panes: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalL,
    },
    // The Source and Target cards.
    card: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalM,
        minWidth: 0,
    },
    // The card icon in a brand-tinted circle, like the page's section cards (smaller).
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
    },
    hint: {
        color: tokens.colorNeutralForeground3,
    },
});
