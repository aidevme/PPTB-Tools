import { makeStyles, shorthands, tokens } from '@fluentui/react-components';

/** Styles for `ImportFileDialog`. */
export const useImportFileDialogStyles = makeStyles({
    body: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalM,
    },
    // The drop zone: a dashed box that is also a button opening the file dialog.
    dropZone: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: tokens.spacingVerticalS,
        minHeight: '180px',
        padding: `${tokens.spacingVerticalXL} ${tokens.spacingHorizontalL}`,
        boxSizing: 'border-box',
        textAlign: 'center',
        cursor: 'pointer',
        backgroundColor: tokens.colorNeutralBackground2,
        ...shorthands.border(tokens.strokeWidthThick, 'dashed', tokens.colorNeutralStroke1),
        borderRadius: tokens.borderRadiusLarge,
        ':hover': {
            backgroundColor: tokens.colorNeutralBackground2Hover,
            ...shorthands.borderColor(tokens.colorBrandStroke1),
        },
        ':focus-visible': {
            outlineStyle: 'solid',
            outlineWidth: tokens.strokeWidthThick,
            outlineColor: tokens.colorStrokeFocus2,
            outlineOffset: '2px',
        },
    },
    // While a file is dragged over the zone.
    dragging: {
        backgroundColor: tokens.colorBrandBackground2,
        ...shorthands.borderColor(tokens.colorBrandStroke1),
        ':hover': {
            backgroundColor: tokens.colorBrandBackground2,
        },
    },
    // While the file dialog is open or the file is read.
    busy: {
        cursor: 'progress',
    },
    hint: {
        color: tokens.colorNeutralForeground3,
    },
});
