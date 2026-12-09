import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `ProgressOverlay`. */
export const useProgressOverlayStyles = makeStyles({
    // Covers the whole tool, above every dialog, and blocks clicks while the work runs. The page stays visible behind
    // it, dimmed like behind a modal Fluent dialog.
    overlay: {
        position: 'fixed',
        inset: 0,
        zIndex: 1000000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: tokens.colorBackgroundOverlay,
    },
    // The centered panel with the spinner and the current item.
    panel: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: tokens.spacingVerticalM,
        width: 'min(480px, calc(100vw - 48px))',
        padding: `${tokens.spacingVerticalXXL} ${tokens.spacingHorizontalXXL}`,
        borderRadius: tokens.borderRadiusXLarge,
        backgroundColor: tokens.colorNeutralBackground1,
        boxShadow: tokens.shadow64,
        textAlign: 'center',
    },
    current: {
        overflowWrap: 'anywhere',
    },
    detail: {
        color: tokens.colorNeutralForeground3,
        overflowWrap: 'anywhere',
    },
    progress: {
        width: '100%',
    },
});
