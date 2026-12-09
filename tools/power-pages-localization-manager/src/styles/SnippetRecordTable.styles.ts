import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `SnippetRecordTable`. */
export const useSnippetRecordTableStyles = makeStyles({
    wrapper: {
        overflowX: 'auto',
        border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
        borderRadius: tokens.borderRadiusMedium,
    },
    // Below this width the wrapper scrolls sideways instead of squashing the columns.
    table: {
        minWidth: '900px',
    },
    row: {
        cursor: 'pointer',
    },
    selectedRow: {
        backgroundColor: tokens.colorNeutralBackground1Selected,
    },
    // Applied to the header cell and to its sort button, which doesn't inherit the cell's font weight.
    headerCell: {
        fontWeight: tokens.fontWeightSemibold,
    },
    selectionCell: {
        width: '44px',
        boxSizing: 'border-box',
        cursor: 'default',
    },
    nameColumn: {
        width: '26%',
    },
    websiteColumn: {
        width: '20%',
    },
    languageColumn: {
        width: '16%',
    },
    // Room for the file type icon and the type name.
    typeColumn: {
        width: '100px',
        boxSizing: 'border-box',
    },
    // Room for a date and time (hours and minutes) in any locale format.
    createdColumn: {
        width: '170px',
        boxSizing: 'border-box',
    },
    // One line, cut off with an ellipsis; the whole value is in the details panel.
    truncate: {
        display: 'block',
        overflow: 'hidden',
        whiteSpace: 'nowrap',
        textOverflow: 'ellipsis',
    },
    nameCell: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
        minWidth: 0,
    },
    link: {
        overflow: 'hidden',
        whiteSpace: 'nowrap',
        textOverflow: 'ellipsis',
        textAlign: 'left',
    },
    empty: {
        color: tokens.colorNeutralForeground3,
        fontStyle: 'italic',
    },
});
