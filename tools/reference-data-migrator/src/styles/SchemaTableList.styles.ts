import { makeStyles, shorthands, tokens } from '@fluentui/react-components';

/**
 * Styles for `SchemaTableList`: the schema's tables as a vertical list; the selected one is marked in brand color.
 * The list fills its panel and scrolls inside it.
 */
export const useSchemaTableListStyles = makeStyles({
    list: {
        display: 'flex',
        flexDirection: 'column',
        flexGrow: 1,
        minHeight: 0,
        overflowY: 'auto',
        padding: tokens.spacingVerticalXS,
    },
    item: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: '2px',
        padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalM}`,
        textAlign: 'left',
        fontFamily: 'inherit',
        fontSize: tokens.fontSizeBase300,
        color: tokens.colorNeutralForeground1,
        backgroundColor: 'transparent',
        ...shorthands.border(0),
        ...shorthands.borderLeft(tokens.strokeWidthThicker, 'solid', 'transparent'),
        borderRadius: tokens.borderRadiusMedium,
        cursor: 'pointer',
        ':hover': {
            backgroundColor: tokens.colorSubtleBackgroundHover,
        },
        ':focus-visible': {
            outlineStyle: 'solid',
            outlineWidth: tokens.strokeWidthThick,
            outlineColor: tokens.colorStrokeFocus2,
        },
    },
    selected: {
        fontWeight: tokens.fontWeightSemibold,
        backgroundColor: tokens.colorBrandBackground2,
        ...shorthands.borderLeft(tokens.strokeWidthThicker, 'solid', tokens.colorBrandStroke1),
        ':hover': {
            backgroundColor: tokens.colorBrandBackground2Hover,
        },
    },
    meta: {
        fontSize: tokens.fontSizeBase200,
        fontWeight: tokens.fontWeightRegular,
        color: tokens.colorNeutralForeground3,
    },
});
