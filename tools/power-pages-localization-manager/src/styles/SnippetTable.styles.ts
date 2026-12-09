import { makeStyles, shorthands, tokens } from '@fluentui/react-components';

/** Width of the checkbox column, in pixels. */
export const SNIPPET_TABLE_SELECTION_WIDTH = 44;
/** Width of each narrow column (Type, All, every site language), in pixels: room for an "All languages" badge on one line. */
export const SNIPPET_TABLE_NARROW_WIDTH = 120;
/** Width of a column for a language the site doesn't use, in pixels: room for a "Language not provisioned" badge on one line. */
export const SNIPPET_TABLE_NOT_PROVISIONED_WIDTH = 190;
/** Width of the Modified column, in pixels: room for a date and time (hours and minutes) in any locale format. */
export const SNIPPET_TABLE_DATE_WIDTH = 170;
/** The narrowest the Name column gets before the table scrolls sideways, in pixels. */
export const SNIPPET_TABLE_NAME_MIN_WIDTH = 260;

/** Styles for `SnippetTable`. */
export const useSnippetTableStyles = makeStyles({
    wrapper: {
        overflowX: 'auto',
        border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
        borderRadius: tokens.borderRadiusMedium,
    },
    // The table's minimum width is set inline from the number of columns (see SnippetTable), so the Name column
    // keeps SNIPPET_TABLE_NAME_MIN_WIDTH and the wrapper scrolls sideways instead of squashing it.
    table: {},
    row: {
        cursor: 'pointer',
    },
    selectedRow: {
        backgroundColor: tokens.colorNeutralBackground1Selected,
    },
    // The name as a one-line link, cut off with an ellipsis, like the Records table.
    nameCell: {
        display: 'flex',
        alignItems: 'center',
        minWidth: 0,
    },
    link: {
        overflow: 'hidden',
        whiteSpace: 'nowrap',
        textOverflow: 'ellipsis',
        textAlign: 'left',
    },
    // No fixed width: with the table's fixed layout, Name takes whatever the narrow columns leave.
    nameColumn: {},
    // border-box: the cell padding is part of the width, so the table's minimum width adds up.
    narrowColumn: {
        width: `${SNIPPET_TABLE_NARROW_WIDTH}px`,
        boxSizing: 'border-box',
    },
    // Applied to the header cell and to its sort button, which doesn't inherit the cell's font weight.
    headerCell: {
        fontWeight: tokens.fontWeightSemibold,
    },
    // The checkbox column; clicks on it select the row instead of opening the details.
    selectionCell: {
        width: `${SNIPPET_TABLE_SELECTION_WIDTH}px`,
        boxSizing: 'border-box',
        cursor: 'default',
    },
    // Columns for environment languages the site doesn't use.
    notOnSite: {
        color: tokens.colorNeutralForegroundDisabled,
    },
    dateColumn: {
        width: `${SNIPPET_TABLE_DATE_WIDTH}px`,
        boxSizing: 'border-box',
    },
    notProvisionedColumn: {
        width: `${SNIPPET_TABLE_NOT_PROVISIONED_WIDTH}px`,
        boxSizing: 'border-box',
    },
    // The "Language not provisioned" badge: orange (Fluent's dark orange palette, which adapts to the theme), on one
    // line like the status badges.
    notProvisionedBadge: {
        whiteSpace: 'nowrap',
        flexShrink: 0,
        backgroundColor: tokens.colorPaletteDarkOrangeBackground1,
        color: tokens.colorPaletteDarkOrangeForeground1,
        ...shorthands.borderColor(tokens.colorPaletteDarkOrangeBorder1),
    },
});
