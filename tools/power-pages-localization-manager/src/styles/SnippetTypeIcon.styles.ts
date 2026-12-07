import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `SnippetTypeIcon`. */
export const useSnippetTypeIconStyles = makeStyles({
    // Tooltip target: sized to the icon, without the inline baseline gap under the image.
    root: {
        display: 'inline-flex',
        verticalAlign: 'middle',
    },
    // Icon followed by the type name.
    withLabel: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
        verticalAlign: 'middle',
        whiteSpace: 'nowrap',
    },
});
