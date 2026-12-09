import { makeStyles, tokens } from '@fluentui/react-components';

/** Line height of the code and the line numbers, so they stay lined up. */
const LINE_HEIGHT = '20px';

/**
 * Styles for `HtmlCodeView`: a read-only code editor look, with Prism's token classes coloured from Fluent tokens so
 * the highlighting works in the light and dark themes.
 */
export const useHtmlCodeViewStyles = makeStyles({
    root: {
        display: 'flex',
        alignItems: 'flex-start',
        maxHeight: '480px',
        minHeight: '200px',
        overflow: 'auto',
        border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke1}`,
        borderRadius: tokens.borderRadiusMedium,
        backgroundColor: tokens.colorNeutralBackground3,
        fontFamily: tokens.fontFamilyMonospace,
        fontSize: tokens.fontSizeBase200,
        lineHeight: LINE_HEIGHT,
        ':focus-visible': {
            outline: `${tokens.strokeWidthThick} solid ${tokens.colorStrokeFocus2}`,
            outlineOffset: '1px',
        },
    },
    // Line numbers, kept in view when scrolling sideways.
    gutter: {
        position: 'sticky',
        left: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        minWidth: '40px',
        padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalS}`,
        boxSizing: 'border-box',
        color: tokens.colorNeutralForeground4,
        backgroundColor: tokens.colorNeutralBackground4,
        borderRight: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
        userSelect: 'none',
        alignSelf: 'stretch',
    },
    code: {
        flexGrow: 1,
        margin: 0,
        padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalM}`,
        fontFamily: 'inherit',
        fontSize: 'inherit',
        lineHeight: 'inherit',
        whiteSpace: 'pre',
        tabSize: 2,
        color: tokens.colorNeutralForeground1,
        // Prism's token classes.
        '& .token.comment, & .token.prolog, & .token.doctype, & .token.cdata': {
            color: tokens.colorNeutralForeground3,
            fontStyle: 'italic',
        },
        '& .token.tag': {
            color: tokens.colorBrandForeground1,
        },
        '& .token.tag .token.punctuation, & .token.punctuation': {
            color: tokens.colorNeutralForeground3,
        },
        '& .token.attr-name, & .token.property': {
            color: tokens.colorPaletteRedForeground1,
        },
        '& .token.attr-value, & .token.string, & .token.url': {
            color: tokens.colorPaletteGreenForeground1,
        },
        '& .token.selector': {
            color: tokens.colorPaletteBerryForeground1,
        },
        '& .token.keyword, & .token.atrule, & .token.important, & .token.rule': {
            color: tokens.colorPalettePurpleForeground2,
        },
        '& .token.number, & .token.unit, & .token.boolean': {
            color: tokens.colorPaletteDarkOrangeForeground1,
        },
        '& .token.function': {
            color: tokens.colorPaletteMarigoldForeground1,
        },
        '& .token.entity': {
            color: tokens.colorPaletteTealForeground2,
        },
    },
    empty: {
        padding: tokens.spacingVerticalM,
        color: tokens.colorNeutralForeground3,
    },
});
