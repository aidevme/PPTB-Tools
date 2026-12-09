import { makeStyles, tokens } from '@fluentui/react-components';

/** Width of the label column, as on a model-driven form. */
const LABEL_WIDTH = '180px';

/** Styles for `ContentSnippetRecord`, the content snippet form laid out like a model-driven form. */
export const useContentSnippetRecordStyles = makeStyles({
    root: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalM,
    },
    card: {
        gap: tokens.spacingVerticalL,
    },
    // Label in a fixed column on the left, the control beside it.
    field: {
        gridTemplateColumns: `${LABEL_WIDTH} minmax(0, 1fr)`,
        columnGap: tokens.spacingHorizontalS,
    },
    // Display Name, Type and Content Snippet Language are narrower than Name and Website.
    narrow: {
        width: '100%',
        maxWidth: '620px',
        minWidth: 0,
        boxSizing: 'border-box',
    },
    // Display Name: the input, then the "Same as Name" checkbox on the same line.
    inlineRow: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
    },
    inlineInput: {
        flexGrow: 1,
        minWidth: 0,
    },
    inlineCheckbox: {
        flexShrink: 0,
        whiteSpace: 'nowrap',
    },
    // A dropdown option (and the selected value): a flag or icon, then the name.
    option: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
        minWidth: 0,
    },
    optionIcon: {
        flexShrink: 0,
        fontSize: '20px',
        color: tokens.colorBrandForeground1,
    },
    optionText: {
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
    },
    // A read-only lookup: the related record as a tag in a filled box like the other fields.
    lookup: {
        display: 'flex',
        alignItems: 'center',
        minHeight: '32px',
        padding: `0 ${tokens.spacingHorizontalS}`,
        boxSizing: 'border-box',
        backgroundColor: tokens.colorNeutralBackground3,
        borderRadius: tokens.borderRadiusMedium,
    },
    // Lines the Source/Preview tabs and the HTML preview up with the value box.
    indent: {
        marginLeft: `calc(${LABEL_WIDTH} + ${tokens.spacingHorizontalS})`,
    },
});
