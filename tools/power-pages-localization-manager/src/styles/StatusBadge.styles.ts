import { makeStyles } from '@fluentui/react-components';

/** Styles for `StatusBadge`. */
export const useStatusBadgeStyles = makeStyles({
    // One line: a label such as "All languages" never wraps inside the badge.
    badge: {
        whiteSpace: 'nowrap',
        flexShrink: 0,
    },
});
