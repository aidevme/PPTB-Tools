import { makeStyles, shorthands, tokens } from '@fluentui/react-components';

/**
 * Styles for `Footer`: a full-width, brand-tinted band at the bottom of the page (mirroring the header's gradient) with
 * the tool's identity on the left, a reminder in the middle and the documentation and repository links on the right.
 */
export const useFooterStyles = makeStyles({
    footer: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalXL}`,
        flexWrap: 'wrap',
        // Pushes the footer to the bottom of the window when the page content is shorter than the window.
        marginTop: 'auto',
        padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalXXL}`,
        backgroundImage: `linear-gradient(300deg, ${tokens.colorBrandBackground2} 0%, ${tokens.colorNeutralBackground1} 65%)`,
        ...shorthands.borderTop(tokens.strokeWidthThin, 'solid', tokens.colorNeutralStroke2),
    },
    identity: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
        flexShrink: 0,
    },
    icon: {
        width: '28px',
        height: '28px',
    },
    identityText: {
        display: 'flex',
        flexDirection: 'column',
        lineHeight: tokens.lineHeightBase200,
    },
    toolName: {
        fontSize: tokens.fontSizeBase200,
        fontWeight: tokens.fontWeightSemibold,
        color: tokens.colorNeutralForeground1,
    },
    toolMeta: {
        fontSize: tokens.fontSizeBase100,
        color: tokens.colorNeutralForeground3,
    },
    reminder: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalXS,
        flex: '1 1 320px',
        minWidth: 0,
        fontSize: tokens.fontSizeBase200,
        color: tokens.colorNeutralForeground3,
    },
    reminderIcon: {
        flexShrink: 0,
        fontSize: '14px',
    },
    links: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalXS,
        flexShrink: 0,
    },
    externalIcon: {
        fontSize: '12px',
        marginLeft: tokens.spacingHorizontalXXS,
        color: tokens.colorNeutralForeground3,
    },
});
