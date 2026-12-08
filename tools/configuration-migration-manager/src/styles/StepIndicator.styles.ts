import { makeStyles, shorthands, tokens } from '@fluentui/react-components';

/** Styles for `StepIndicator`: numbered steps joined by a line; the current and completed steps use the brand color. */
export const useStepIndicatorStyles = makeStyles({
    root: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
        margin: 0,
        padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
        listStyleType: 'none',
        overflowX: 'auto',
        backgroundColor: tokens.colorNeutralBackground1,
        ...shorthands.border(tokens.strokeWidthThin, 'solid', tokens.colorNeutralStroke2),
        borderRadius: tokens.borderRadiusLarge,
        boxShadow: tokens.shadow2,
    },
    item: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
        flexShrink: 0,
    },
    connector: {
        width: '24px',
        height: tokens.strokeWidthThick,
        backgroundColor: tokens.colorNeutralStroke2,
    },
    connectorDone: {
        backgroundColor: tokens.colorBrandStroke1,
    },
    step: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
        padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalS}`,
        fontFamily: 'inherit',
        fontSize: tokens.fontSizeBase300,
        color: tokens.colorNeutralForeground2,
        backgroundColor: 'transparent',
        ...shorthands.border(0),
        borderRadius: tokens.borderRadiusMedium,
        cursor: 'pointer',
        ':hover': {
            backgroundColor: tokens.colorSubtleBackgroundHover,
        },
        ':disabled': {
            cursor: 'default',
            color: tokens.colorNeutralForegroundDisabled,
            backgroundColor: 'transparent',
        },
        ':focus-visible': {
            outlineStyle: 'solid',
            outlineWidth: tokens.strokeWidthThick,
            outlineColor: tokens.colorStrokeFocus2,
        },
    },
    current: {
        fontWeight: tokens.fontWeightSemibold,
        color: tokens.colorNeutralForeground1,
    },
    number: {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '24px',
        height: '24px',
        borderRadius: tokens.borderRadiusCircular,
        fontSize: tokens.fontSizeBase200,
        fontWeight: tokens.fontWeightSemibold,
        color: tokens.colorNeutralForeground3,
        ...shorthands.border(tokens.strokeWidthThin, 'solid', tokens.colorNeutralStroke1),
    },
    numberCurrent: {
        color: tokens.colorNeutralForegroundOnBrand,
        backgroundColor: tokens.colorBrandBackground,
        ...shorthands.borderColor(tokens.colorBrandBackground),
    },
    numberDone: {
        color: tokens.colorBrandForeground1,
        backgroundColor: tokens.colorBrandBackground2,
        ...shorthands.borderColor(tokens.colorBrandStroke2),
    },
});
