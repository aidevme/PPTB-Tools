import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `SiteSelector`. */
export const useSiteSelectorStyles = makeStyles({
    // Site, then Data Model, on one line; they wrap on narrow widths.
    row: {
        display: 'flex',
        alignItems: 'flex-end',
        gap: tokens.spacingHorizontalL,
        flexWrap: 'wrap',
    },
    dataModelField: {
        alignSelf: 'flex-start',
        minWidth: '180px',
    },
    field: {
        alignSelf: 'flex-start',
        minWidth: '260px',
        maxWidth: '100%',
    },
    // A site name with the globe icon before it, in the dropdown button and in each option.
    value: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
        minWidth: 0,
    },
    icon: {
        flexShrink: 0,
        fontSize: '16px',
        color: tokens.colorBrandForeground1,
    },
    text: {
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
    },
});
