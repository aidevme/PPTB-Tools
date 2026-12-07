import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `ValueEditor`. */
export const useValueEditorStyles = makeStyles({
    root: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXS,
    },
    textarea: {
        width: '100%',
        '& textarea': {
            minHeight: '200px',
            maxHeight: '420px',
        },
    },
    code: {
        '& textarea': {
            fontFamily: tokens.fontFamilyMonospace,
            fontSize: tokens.fontSizeBase200,
        },
    },
});
