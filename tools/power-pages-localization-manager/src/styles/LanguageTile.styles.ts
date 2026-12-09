import { makeStyles, shorthands, tokens } from '@fluentui/react-components';

/** Styles for `LanguageTile`: a raised tile that lifts on hover, with a brand edge for the base language. */
export const useLanguageTileStyles = makeStyles({
    tile: {
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalM,
        padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalM}`,
        borderRadius: tokens.borderRadiusLarge,
        border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
        backgroundColor: tokens.colorNeutralBackground1,
        boxShadow: tokens.shadow2,
        transitionProperty: 'box-shadow, transform, border-color',
        transitionDuration: tokens.durationFast,
        transitionTimingFunction: tokens.curveEasyEase,
        ':hover': {
            boxShadow: tokens.shadow8,
            transform: 'translateY(-1px)',
            ...shorthands.borderColor(tokens.colorNeutralStroke1Hover),
        },
        '@media (prefers-reduced-motion: reduce)': {
            transitionDuration: '0s',
            ':hover': { transform: 'none' },
        },
    },
    // The base language: brand-tinted background and a brand accent along the left edge.
    base: {
        backgroundImage: `linear-gradient(120deg, ${tokens.colorBrandBackground2} 0%, ${tokens.colorNeutralBackground1} 70%)`,
        ...shorthands.borderColor(tokens.colorBrandStroke2),
        '::before': {
            content: '""',
            position: 'absolute',
            left: 0,
            top: tokens.spacingVerticalM,
            bottom: tokens.spacingVerticalM,
            width: '3px',
            borderRadius: tokens.borderRadiusCircular,
            backgroundColor: tokens.colorBrandBackground,
        },
    },
    text: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXXS,
        minWidth: 0,
        flexGrow: 1,
    },
    nameRow: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
        minWidth: 0,
    },
    name: {
        fontWeight: tokens.fontWeightSemibold,
        overflow: 'hidden',
        whiteSpace: 'nowrap',
        textOverflow: 'ellipsis',
    },
    unknown: {
        fontStyle: 'italic',
        color: tokens.colorNeutralForeground3,
    },
    meta: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
        color: tokens.colorNeutralForeground3,
    },
    // The culture code as a small monospace pill.
    code: {
        padding: `0 ${tokens.spacingHorizontalS}`,
        borderRadius: tokens.borderRadiusCircular,
        backgroundColor: tokens.colorNeutralBackground3,
        border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
        fontFamily: tokens.fontFamilyMonospace,
        fontSize: tokens.fontSizeBase200,
        color: tokens.colorNeutralForeground2,
    },
});
