import { makeStyles, tokens } from '@fluentui/react-components';

/** Shared styles of the Export data steps: the summary line, the tables, status cells and the overall progress. */
export const useExportStepStyles = makeStyles({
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
        width: '120px',
        textAlign: 'right',
        fontVariantNumeric: 'tabular-nums',
        // Keeps the numbers clear of the left-aligned text column that follows.
        paddingRight: tokens.spacingHorizontalXL,
        '& .fui-TableHeaderCell__button': {
            justifyContent: 'flex-end',
        },
    },
    statusCell: {
        width: '170px',
    },
    notes: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: tokens.spacingHorizontalXS,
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
    warnings: {
        margin: 0,
        paddingLeft: tokens.spacingHorizontalXL,
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXS,
    },
});
