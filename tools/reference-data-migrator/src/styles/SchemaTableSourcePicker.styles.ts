import { makeStyles, tokens } from '@fluentui/react-components';

/**
 * Styles for `SchemaTableSourcePicker`: the two choices, the chosen one's dropdown under its radio. The dropdown spans
 * the panel's width, with the same side padding as the Search tables box below it, so both line up.
 */
export const useSchemaTableSourcePickerStyles = makeStyles({
    root: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXS,
        padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalL}`,
    },
    // RadioGroup aligns its children to the start; stretch the chosen one's box to the full width.
    choice: {
        alignSelf: 'stretch',
        display: 'flex',
        flexDirection: 'column',
        paddingBottom: tokens.spacingVerticalS,
    },
    // Fluent's Combobox has a fixed minimum width; stretch it like the search box.
    dropdown: {
        width: '100%',
        minWidth: 0,
    },
    // The checkbox's own padding would indent it past the dropdown's edge.
    filter: {
        marginLeft: `calc(-1 * ${tokens.spacingHorizontalS})`,
    },
});
