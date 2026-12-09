import { makeStyles, shorthands, tokens } from '@fluentui/react-components';

/**
 * Styles for `Header`: the tool name and the connected environments' badges on a subtle brand gradient, with the
 * Refresh and Settings buttons on the right.
 */
export const useHeaderStyles = makeStyles({
    root: {
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: tokens.spacingHorizontalM,
        padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalXXL}`,
        backgroundImage: `linear-gradient(120deg, ${tokens.colorBrandBackground2} 0%, ${tokens.colorNeutralBackground1} 65%)`,
        ...shorthands.borderBottom(tokens.strokeWidthThin, 'solid', tokens.colorNeutralStroke2),
    },
    // The tool's mark: a gradient tile with the migration icon.
    mark: {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '36px',
        height: '36px',
        flexShrink: 0,
        borderRadius: tokens.borderRadiusLarge,
        color: tokens.colorNeutralForegroundOnBrand,
        backgroundImage: `linear-gradient(135deg, ${tokens.colorBrandBackground} 0%, ${tokens.colorPaletteBerryBorderActive} 100%)`,
        boxShadow: tokens.shadow4,
        fontSize: '22px',
    },
    titles: {
        display: 'flex',
        flexDirection: 'column',
        flexGrow: 1,
        minWidth: 0,
    },
    subtitle: {
        color: tokens.colorNeutralForeground3,
    },
    // The connected environments' badges, under the subtitle.
    environments: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: tokens.spacingHorizontalXS,
        marginTop: tokens.spacingVerticalXS,
    },
    // The Refresh and Settings buttons, side by side in the header's top-right corner.
    actions: {
        display: 'flex',
        alignSelf: 'flex-start',
        gap: tokens.spacingHorizontalXS,
    },
});
