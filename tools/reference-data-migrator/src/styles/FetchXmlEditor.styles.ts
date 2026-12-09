import { makeStyles, shorthands, tokens } from '@fluentui/react-components';

// The highlighted code and the textarea must lay out text identically, so they share these metrics.
const CODE = {
    fontFamily: tokens.fontFamilyMonospace,
    fontSize: '13px',
    lineHeight: '20px',
    padding: '8px 12px',
    tabSize: 4,
} as const;

/** Styles for `FetchXmlEditor`: the frame with line numbers, the highlighted code under the textarea, and the colors. */
export const useFetchXmlEditorStyles = makeStyles({
    root: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXS,
    },
    toolbar: {
        display: 'flex',
        justifyContent: 'flex-end',
    },
    frame: {
        display: 'flex',
        minHeight: '76px',
        resize: 'vertical',
        overflow: 'hidden',
        backgroundColor: tokens.colorNeutralBackground1,
        borderRadius: tokens.borderRadiusMedium,
        ...shorthands.border(tokens.strokeWidthThin, 'solid', tokens.colorNeutralStroke1),
        ':focus-within': {
            ...shorthands.borderColor(tokens.colorCompoundBrandStroke),
            boxShadow: `inset 0 -2px 0 ${tokens.colorCompoundBrandStroke}`,
        },
    },
    invalid: {
        ...shorthands.borderColor(tokens.colorPaletteRedBorder2),
    },
    gutter: {
        ...CODE,
        paddingLeft: tokens.spacingHorizontalS,
        paddingRight: tokens.spacingHorizontalS,
        minWidth: '28px',
        textAlign: 'right',
        overflow: 'hidden',
        userSelect: 'none',
        color: tokens.colorNeutralForeground4,
        backgroundColor: tokens.colorNeutralBackground2,
        ...shorthands.borderRight(tokens.strokeWidthThin, 'solid', tokens.colorNeutralStroke2),
    },
    editor: {
        position: 'relative',
        flexGrow: 1,
        minWidth: 0,
    },
    layer: {
        ...CODE,
        position: 'absolute',
        inset: 0,
        margin: 0,
        border: 'none',
        boxSizing: 'border-box',
        whiteSpace: 'pre',
        overflowWrap: 'normal',
    },
    highlight: {
        overflow: 'hidden',
        pointerEvents: 'none',
        color: tokens.colorNeutralForeground1,
    },
    input: {
        overflow: 'auto',
        resize: 'none',
        outline: 'none',
        color: 'transparent',
        backgroundColor: 'transparent',
        caretColor: tokens.colorNeutralForeground1,
        '::placeholder': {
            color: tokens.colorNeutralForeground4,
        },
        // Selected text is drawn by the textarea itself, over the highlighted copy, so it stays readable.
        '::selection': {
            backgroundColor: tokens.colorBrandBackground2,
            color: tokens.colorNeutralForeground1,
        },
    },
    punctuation: { color: tokens.colorNeutralForeground3 },
    tagName: { color: tokens.colorPaletteBlueForeground2 },
    attributeName: { color: tokens.colorPaletteBerryForeground2 },
    attributeValue: { color: tokens.colorPaletteDarkOrangeForeground2 },
    comment: { color: tokens.colorPaletteGreenForeground2, fontStyle: 'italic' },
});
