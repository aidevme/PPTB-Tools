import { makeStyles, shorthands, tokens } from '@fluentui/react-components';

/**
 * Shared layout of the Create schema steps: panels (cards with a header and a scrolling body), the two-column
 * layouts, and the empty states. Each step uses these with its own content.
 */
export const useSchemaStepStyles = makeStyles({
    intro: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXS,
    },
    lead: {
        color: tokens.colorNeutralForeground3,
    },
    // Two equal panels of the same height, stacked on narrow windows.
    columns: {
        display: 'grid',
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
        gap: tokens.spacingHorizontalL,
        alignItems: 'stretch',
        '@media (max-width: 760px)': {
            gridTemplateColumns: 'minmax(0, 1fr)',
        },
    },
    // A panel that takes its height from the other panel of `columns` or `sidebar`: size containment keeps its own content out of
    // the row height, so the row is as tall as the other panel and this one stretches to it. Stacked, it sizes itself.
    followHeight: {
        contain: 'size',
        '@media (max-width: 760px)': {
            contain: 'none',
        },
    },
    // The body of a `followHeight` panel: fills the panel and scrolls when its content is taller.
    fillBody: {
        flexGrow: 1,
        minHeight: 0,
        maxHeight: 'none',
        '@media (max-width: 760px)': {
            maxHeight: '420px',
        },
    },
    // The table list on the left, the table's details on the right: both panels as tall as the taller details panel,
    // and at least 480px, so short details (no relationships) still get a full-size panel. Stacked, each sizes itself.
    sidebar: {
        display: 'grid',
        gridTemplateColumns: 'minmax(200px, 260px) minmax(0, 1fr)',
        gridAutoRows: 'minmax(480px, auto)',
        gap: tokens.spacingHorizontalL,
        alignItems: 'stretch',
        '@media (max-width: 720px)': {
            gridTemplateColumns: 'minmax(0, 1fr)',
            gridAutoRows: 'auto',
        },
    },
    panel: {
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
        backgroundColor: tokens.colorNeutralBackground1,
        ...shorthands.border(tokens.strokeWidthThin, 'solid', tokens.colorNeutralStroke2),
        borderRadius: tokens.borderRadiusLarge,
        boxShadow: tokens.shadow2,
        overflow: 'hidden',
    },
    panelHeader: {
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: tokens.spacingHorizontalS,
        padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
        ...shorthands.borderBottom(tokens.strokeWidthThin, 'solid', tokens.colorNeutralStroke2),
    },
    panelTitle: {
        flexGrow: 1,
    },
    panelTools: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'flex-end',
        gap: tokens.spacingHorizontalS,
        padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalL}`,
        ...shorthands.borderBottom(tokens.strokeWidthThin, 'solid', tokens.colorNeutralStroke2),
    },
    // Fluent's SearchBox caps itself at 468px; lift that so it fills the toolbar with equal gaps on both sides.
    grow: {
        flexGrow: 1,
        minWidth: '160px',
        maxWidth: 'none',
    },
    // Grows to fill a stretched panel, and scrolls past 420px.
    panelBody: {
        flexGrow: 1,
        maxHeight: '420px',
        overflowY: 'auto',
    },
    panelContent: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalL,
        padding: tokens.spacingHorizontalL,
    },
    row: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
        padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalL}`,
        minHeight: '36px',
        ...shorthands.borderBottom(tokens.strokeWidthThin, 'solid', tokens.colorNeutralStroke3),
        ':last-child': {
            ...shorthands.borderBottom(0),
        },
    },
    rowMain: {
        display: 'flex',
        flexDirection: 'column',
        flexGrow: 1,
        minWidth: 0,
    },
    secondary: {
        color: tokens.colorNeutralForeground3,
        fontSize: tokens.fontSizeBase200,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
    },
    empty: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: tokens.spacingVerticalS,
        padding: `${tokens.spacingVerticalXXL} ${tokens.spacingHorizontalL}`,
        textAlign: 'center',
        color: tokens.colorNeutralForeground3,
    },
    emptyIcon: {
        fontSize: '32px',
        color: tokens.colorNeutralForeground4,
    },
    // A label, its explanation and a table, stacked.
    compare: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXS,
    },
    // A bordered table that scrolls when it has many rows.
    tableWrap: {
        marginTop: tokens.spacingVerticalXS,
        maxHeight: '320px',
        overflowY: 'auto',
        ...shorthands.border(tokens.strokeWidthThin, 'solid', tokens.colorNeutralStroke2),
        borderRadius: tokens.borderRadiusMedium,
        // Semibold column headers.
        '& .fui-TableHeaderCell, & .fui-TableHeaderCell__button': {
            fontWeight: tokens.fontWeightSemibold,
        },
    },
    // The narrow checkbox column of a table.
    checkCell: {
        width: '88px',
    },
});
