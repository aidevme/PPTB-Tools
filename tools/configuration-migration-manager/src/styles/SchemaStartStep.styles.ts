import { makeStyles, shorthands, tokens } from '@fluentui/react-components';

/** Styles for `SchemaStartStep`: two large choice cards, New schema and Load schema. */
export const useSchemaStartStepStyles = makeStyles({
    grid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
        gap: tokens.spacingHorizontalL,
    },
    choice: {
        display: 'flex',
        alignItems: 'flex-start',
        gap: tokens.spacingHorizontalL,
        padding: tokens.spacingHorizontalXL,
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
        ':hover': {
            transform: 'translateY(-2px)',
            boxShadow: tokens.shadow16,
            ...shorthands.borderColor(tokens.colorBrandStroke1),
        },
        ':focus-visible': {
            outlineStyle: 'solid',
            outlineWidth: tokens.strokeWidthThick,
            outlineColor: tokens.colorStrokeFocus2,
            outlineOffset: '2px',
        },
        '@media (prefers-reduced-motion: reduce)': {
            transitionDuration: '0.01ms',
            ':hover': { transform: 'none' },
        },
    },
    icon: {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        width: '48px',
        height: '48px',
        borderRadius: tokens.borderRadiusCircular,
        fontSize: '24px',
        color: tokens.colorBrandForeground1,
        backgroundColor: tokens.colorBrandBackground2,
    },
    text: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXS,
    },
    description: {
        color: tokens.colorNeutralForeground3,
    },
});
