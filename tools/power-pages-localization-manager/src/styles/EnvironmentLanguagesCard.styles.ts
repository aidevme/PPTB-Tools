import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `EnvironmentLanguagesCard`. */
export const useEnvironmentLanguagesCardStyles = makeStyles({
    // The language icon in a brand-tinted circle, left of the title.
    headerIcon: {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '40px',
        height: '40px',
        borderRadius: tokens.borderRadiusCircular,
        backgroundColor: tokens.colorBrandBackground2,
        color: tokens.colorBrandForeground2,
        fontSize: '22px',
    },
    titleRow: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
        flexWrap: 'wrap',
    },
    // Tiles / Table switch, drawn as one segmented control.
    layoutSwitch: {
        display: 'flex',
        gap: tokens.spacingHorizontalXXS,
        padding: tokens.spacingHorizontalXXS,
        borderRadius: tokens.borderRadiusMedium,
        backgroundColor: tokens.colorNeutralBackground3,
    },
    // Responsive tile grid: as many 240px+ columns as fit.
    grid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
        gap: tokens.spacingHorizontalM,
    },
    headerActions: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
    },
    body: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalS,
    },
    nameCell: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
    },
    hint: {
        color: tokens.colorNeutralForeground3,
    },
    unknown: {
        fontStyle: 'italic',
        color: tokens.colorNeutralForeground3,
    },
    // Applied to the header cell and to its sort button, which doesn't inherit the cell's font weight.
    headerCell: {
        fontWeight: tokens.fontWeightSemibold,
    },
});
