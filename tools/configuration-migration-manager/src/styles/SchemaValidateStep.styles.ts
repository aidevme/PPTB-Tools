import { makeStyles, shorthands, tokens } from '@fluentui/react-components';

/** Styles for `SchemaValidateStep`: the colored summary tiles and the list of issues. */
export const useSchemaValidateStepStyles = makeStyles({
    summary: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
        gap: tokens.spacingHorizontalM,
    },
    // A summary tile: an icon circle, the number and its label, with an accent line along the top. The accent classes
    // below set the colors through CSS variables, so every tile shares this layout.
    tile: {
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalM,
        padding: `${tokens.spacingVerticalL} ${tokens.spacingHorizontalL}`,
        overflow: 'hidden',
        backgroundColor: tokens.colorNeutralBackground1,
        ...shorthands.border(tokens.strokeWidthThin, 'solid', tokens.colorNeutralStroke2),
        borderRadius: tokens.borderRadiusLarge,
        boxShadow: tokens.shadow4,
        transitionProperty: 'transform, box-shadow',
        transitionDuration: tokens.durationNormal,
        transitionTimingFunction: tokens.curveDecelerateMid,
        '::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '3px',
            backgroundColor: 'var(--tile-accent)',
        },
        ':hover': {
            transform: 'translateY(-2px)',
            boxShadow: tokens.shadow8,
        },
        '@media (prefers-reduced-motion: reduce)': {
            transitionDuration: '0.01ms',
            ':hover': { transform: 'none' },
        },
    },
    tileIcon: {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        width: '44px',
        height: '44px',
        borderRadius: tokens.borderRadiusCircular,
        fontSize: '22px',
        color: 'var(--tile-foreground)',
        backgroundColor: 'var(--tile-background)',
    },
    tileText: {
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
    },
    tileValue: {
        fontSize: tokens.fontSizeHero700,
        lineHeight: tokens.lineHeightHero700,
        fontWeight: tokens.fontWeightSemibold,
        color: 'var(--tile-foreground)',
    },
    tileLabel: {
        color: tokens.colorNeutralForeground3,
    },
    brand: {
        '--tile-accent': tokens.colorBrandStroke1,
        '--tile-foreground': tokens.colorBrandForeground1,
        '--tile-background': tokens.colorBrandBackground2,
    },
    teal: {
        '--tile-accent': tokens.colorPaletteTealBorderActive,
        '--tile-foreground': tokens.colorPaletteTealForeground2,
        '--tile-background': tokens.colorPaletteTealBackground2,
    },
    berry: {
        '--tile-accent': tokens.colorPaletteBerryBorderActive,
        '--tile-foreground': tokens.colorPaletteBerryForeground2,
        '--tile-background': tokens.colorPaletteBerryBackground2,
    },
    orange: {
        '--tile-accent': tokens.colorPaletteDarkOrangeBorderActive,
        '--tile-foreground': tokens.colorPaletteDarkOrangeForeground2,
        '--tile-background': tokens.colorPaletteDarkOrangeBackground2,
    },
    issues: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalS,
    },
    saveRow: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: tokens.spacingHorizontalM,
    },
});
