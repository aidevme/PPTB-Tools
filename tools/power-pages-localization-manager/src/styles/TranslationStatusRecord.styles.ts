import { makeStyles, tokens } from '@fluentui/react-components';

/** Width of the label column, as on a model-driven form (the same as `ContentSnippetRecord`'s). */
const LABEL_WIDTH = '180px';

/** Styles for `TranslationStatusRecord`, the snippet summary laid out like a model-driven form. */
export const useTranslationStatusRecordStyles = makeStyles({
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
    narrow: {
        width: '100%',
        maxWidth: '620px',
        minWidth: 0,
        boxSizing: 'border-box',
    },
    // A read-only value in a filled box like the other fields: a lookup tag, the type or the translation summary.
    readOnlyBox: {
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: tokens.spacingHorizontalS,
        minHeight: '32px',
        padding: `0 ${tokens.spacingHorizontalS}`,
        boxSizing: 'border-box',
        backgroundColor: tokens.colorNeutralBackground3,
        borderRadius: tokens.borderRadiusMedium,
    },
});
