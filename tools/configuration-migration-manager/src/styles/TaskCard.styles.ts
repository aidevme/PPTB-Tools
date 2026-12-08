import { makeStyles, shorthands, tokens } from '@fluentui/react-components';

/**
 * Styles for `TaskCard`: a large selectable card (a native button) that lifts on hover. The accent classes color the
 * icon circle and the top edge with a Fluent palette, so both themes work.
 */
export const useTaskCardStyles = makeStyles({
    root: {
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: tokens.spacingVerticalM,
        minHeight: '230px',
        padding: `${tokens.spacingVerticalXL} ${tokens.spacingHorizontalXL}`,
        boxSizing: 'border-box',
        overflow: 'hidden',
        textAlign: 'left',
        fontFamily: 'inherit',
        color: tokens.colorNeutralForeground1,
        backgroundColor: tokens.colorNeutralBackground1,
        ...shorthands.border(tokens.strokeWidthThin, 'solid', tokens.colorNeutralStroke2),
        borderRadius: tokens.borderRadiusXLarge,
        boxShadow: tokens.shadow4,
        cursor: 'pointer',
        transitionProperty: 'transform, box-shadow, border-color',
        transitionDuration: tokens.durationNormal,
        transitionTimingFunction: tokens.curveDecelerateMid,
        // The accent line along the top edge.
        '::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '4px',
            backgroundColor: 'var(--task-accent)',
        },
        ':hover': {
            transform: 'translateY(-3px)',
            boxShadow: tokens.shadow16,
            ...shorthands.borderColor('var(--task-accent)'),
            // Fills the icon circle with the accent color.
            '--task-icon-background': 'var(--task-accent)',
            '--task-icon-foreground': tokens.colorNeutralForegroundOnBrand,
        },
        ':focus-visible': {
            outlineStyle: 'solid',
            outlineWidth: tokens.strokeWidthThick,
            outlineColor: tokens.colorStrokeFocus2,
            outlineOffset: '2px',
        },
        '@media (prefers-reduced-motion: reduce)': {
            transitionDuration: '0.01ms',
            ':hover': {
                transform: 'none',
            },
        },
    },
    disabled: {
        cursor: 'not-allowed',
        opacity: 0.6,
        ':hover': {
            transform: 'none',
            boxShadow: tokens.shadow4,
            ...shorthands.borderColor(tokens.colorNeutralStroke2),
            '--task-icon-background': 'var(--task-accent-tint)',
            '--task-icon-foreground': 'var(--task-accent-foreground)',
        },
    },
    // The icon on a tinted circle; it fills with the accent color on hover.
    icon: {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '56px',
        height: '56px',
        borderRadius: tokens.borderRadiusCircular,
        fontSize: '30px',
        color: 'var(--task-icon-foreground, var(--task-accent-foreground))',
        backgroundColor: 'var(--task-icon-background, var(--task-accent-tint))',
        transitionProperty: 'background-color, color',
        transitionDuration: tokens.durationNormal,
        '@media (prefers-reduced-motion: reduce)': {
            transitionDuration: '0.01ms',
        },
    },
    step: {
        color: tokens.colorNeutralForeground3,
        textTransform: 'uppercase',
        letterSpacing: '0.06em',
    },
    description: {
        flexGrow: 1,
        color: tokens.colorNeutralForeground2,
    },
    action: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalXS,
        color: 'var(--task-accent-foreground)',
        fontWeight: tokens.fontWeightSemibold,
    },
    reason: {
        color: tokens.colorNeutralForeground3,
    },
    brand: {
        '--task-accent': tokens.colorBrandBackground,
        '--task-accent-tint': tokens.colorBrandBackground2,
        '--task-accent-foreground': tokens.colorBrandForeground1,
    },
    teal: {
        '--task-accent': tokens.colorPaletteTealBorderActive,
        '--task-accent-tint': tokens.colorPaletteTealBackground2,
        '--task-accent-foreground': tokens.colorPaletteTealForeground2,
    },
    orange: {
        '--task-accent': tokens.colorPaletteDarkOrangeBorderActive,
        '--task-accent-tint': tokens.colorPaletteDarkOrangeBackground2,
        '--task-accent-foreground': tokens.colorPaletteDarkOrangeForeground2,
    },
});
