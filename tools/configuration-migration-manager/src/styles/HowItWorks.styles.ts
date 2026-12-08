import { makeStyles, shorthands, tokens } from '@fluentui/react-components';

/** Styles for `HowItWorks`: the Schema → Export → Import strip under the task cards. */
export const useHowItWorksStyles = makeStyles({
    root: {
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: tokens.spacingHorizontalM,
        padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
        backgroundColor: tokens.colorNeutralBackground2,
        ...shorthands.border(tokens.strokeWidthThin, 'dashed', tokens.colorNeutralStroke2),
        borderRadius: tokens.borderRadiusLarge,
    },
    label: {
        color: tokens.colorNeutralForeground3,
        marginRight: tokens.spacingHorizontalS,
    },
    steps: {
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: tokens.spacingHorizontalS,
        flexGrow: 1,
        margin: 0,
        padding: 0,
        listStyleType: 'none',
    },
    step: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
    },
    number: {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '24px',
        height: '24px',
        borderRadius: tokens.borderRadiusCircular,
        color: tokens.colorNeutralForegroundOnBrand,
        backgroundColor: tokens.colorBrandBackground,
        fontWeight: tokens.fontWeightSemibold,
        fontSize: tokens.fontSizeBase200,
    },
    arrow: {
        color: tokens.colorNeutralForeground3,
    },
});
