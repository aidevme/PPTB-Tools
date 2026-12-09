import { makeStyles, shorthands, tokens } from '@fluentui/react-components';

/** Shared styles of the Import data steps: summary lines, tiles, tables, choices and the record preview. */
export const useImportStepStyles = makeStyles({
    meta: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalXL}`,
        color: tokens.colorNeutralForeground3,
    },
    metaValue: {
        color: tokens.colorNeutralForeground1,
        fontWeight: tokens.fontWeightSemibold,
    },
    tiles: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
        gap: tokens.spacingHorizontalM,
    },
    tile: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXXS,
        padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
        borderRadius: tokens.borderRadiusLarge,
        backgroundColor: tokens.colorNeutralBackground1,
        boxShadow: tokens.shadow2,
        ...shorthands.borderLeft(tokens.strokeWidthThickest, 'solid', tokens.colorBrandStroke1),
    },
    tileCreate: { borderLeftColor: tokens.colorPaletteGreenBorderActive },
    tileUpdate: { borderLeftColor: tokens.colorPaletteBlueBorderActive },
    tileWarn: { borderLeftColor: tokens.colorPaletteMarigoldBorderActive },
    tileValue: {
        fontSize: tokens.fontSizeHero700,
        lineHeight: tokens.lineHeightHero700,
        fontWeight: tokens.fontWeightSemibold,
        fontVariantNumeric: 'tabular-nums',
    },
    tileLabel: {
        color: tokens.colorNeutralForeground3,
    },
    // The cells' own padding plus this lines the first column up with the panel title above the table.
    tableWrap: {
        maxHeight: '460px',
        overflowY: 'auto',
        paddingLeft: tokens.spacingHorizontalS,
        paddingRight: tokens.spacingHorizontalS,
        // Semibold column headers.
        '& .fui-TableHeaderCell, & .fui-TableHeaderCell__button': {
            fontWeight: tokens.fontWeightSemibold,
        },
    },
    // Right-aligned numbers. A header cell wraps its text in a flex button, so the header is aligned through it.
    numberCell: {
        width: '100px',
        textAlign: 'right',
        fontVariantNumeric: 'tabular-nums',
        // Keeps the numbers clear of the left-aligned text column that follows.
        paddingRight: tokens.spacingHorizontalXL,
        '& .fui-TableHeaderCell__button': {
            justifyContent: 'flex-end',
        },
    },
    statusCell: {
        width: '190px',
    },
    expandCell: {
        width: '40px',
    },
    notes: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: tokens.spacingHorizontalXS,
    },
    preview: {
        backgroundColor: tokens.colorNeutralBackground2,
    },
    progress: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXS,
    },
    actions: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: tokens.spacingHorizontalM,
    },
    list: {
        margin: 0,
        paddingLeft: tokens.spacingHorizontalXL,
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXS,
    },
    choices: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalS,
    },
    hint: {
        color: tokens.colorNeutralForeground3,
        paddingLeft: '32px',
    },
    error: {
        color: tokens.colorPaletteRedForeground1,
    },
});
