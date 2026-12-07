import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `TruncatedText`. */
export const useTruncatedTextStyles = makeStyles({
    // One line, cut off with an ellipsis.
    text: {
        display: 'block',
        overflow: 'hidden',
        whiteSpace: 'nowrap',
        textOverflow: 'ellipsis',
    },
    // The full text: line breaks kept, long words wrapped, wider than the default tooltip.
    tooltip: {
        maxWidth: '560px',
        maxHeight: '360px',
        overflow: 'hidden',
        whiteSpace: 'pre-wrap',
        overflowWrap: 'anywhere',
        fontFamily: tokens.fontFamilyMonospace,
        fontSize: tokens.fontSizeBase200,
    },
});
