import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `Header`: a banner card on a soft brand gradient, with an icon tile and an environment status pill. */
export const useHeaderStyles = makeStyles({
    root: {
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: tokens.spacingHorizontalL,
        flexWrap: 'wrap',
        padding: `${tokens.spacingVerticalL} ${tokens.spacingHorizontalXL}`,
        borderRadius: tokens.borderRadiusXLarge,
        border: `${tokens.strokeWidthThin} solid ${tokens.colorBrandStroke2}`,
        backgroundColor: tokens.colorNeutralBackground1,
        backgroundImage: `linear-gradient(115deg, ${tokens.colorBrandBackground2} 0%, ${tokens.colorNeutralBackground1} 55%, ${tokens.colorNeutralBackground1} 100%)`,
        boxShadow: tokens.shadow4,
        // A faint brand glow in the top-right corner.
        '::after': {
            content: '""',
            position: 'absolute',
            top: '-60px',
            right: '-40px',
            width: '220px',
            height: '220px',
            borderRadius: tokens.borderRadiusCircular,
            backgroundImage: `radial-gradient(circle, ${tokens.colorBrandBackground2} 0%, transparent 70%)`,
            pointerEvents: 'none',
        },
    },
    brand: {
        position: 'relative',
        zIndex: 1,
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalL,
        minWidth: 0,
    },
    // The tool icon on a raised white tile.
    iconTile: {
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '56px',
        height: '56px',
        borderRadius: tokens.borderRadiusLarge,
        backgroundColor: tokens.colorNeutralBackground1,
        border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
        boxShadow: tokens.shadow8,
    },
    icon: {
        width: '36px',
        height: '36px',
    },
    titles: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: tokens.spacingVerticalXXS,
        minWidth: 0,
    },
    title: {
        letterSpacing: '-0.01em',
    },
    tagline: {
        color: tokens.colorNeutralForeground3,
    },
    // The connected environment as a status pill.
    pill: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
        maxWidth: '100%',
        marginTop: tokens.spacingVerticalXS,
        padding: `${tokens.spacingVerticalXXS} ${tokens.spacingHorizontalM}`,
        borderRadius: tokens.borderRadiusCircular,
        backgroundColor: tokens.colorNeutralBackground1,
        border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
        boxShadow: tokens.shadow2,
        ':focus-visible': {
            outline: `${tokens.strokeWidthThick} solid ${tokens.colorStrokeFocus2}`,
            outlineOffset: '2px',
        },
    },
    dot: {
        flexShrink: 0,
        width: '8px',
        height: '8px',
        borderRadius: tokens.borderRadiusCircular,
    },
    dotConnected: {
        backgroundColor: tokens.colorPaletteGreenBackground3,
        boxShadow: `0 0 0 3px ${tokens.colorPaletteGreenBackground1}`,
    },
    dotDisconnected: {
        backgroundColor: tokens.colorNeutralForeground4,
    },
    envName: {
        whiteSpace: 'nowrap',
    },
    separator: {
        width: '1px',
        alignSelf: 'stretch',
        backgroundColor: tokens.colorNeutralStroke2,
    },
    host: {
        fontFamily: tokens.fontFamilyMonospace,
        color: tokens.colorNeutralForeground3,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
    },
    // Refresh and Settings, pinned to the top-right corner.
    actions: {
        position: 'relative',
        zIndex: 1,
        alignSelf: 'flex-start',
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalXS,
        marginLeft: 'auto',
    },
});
