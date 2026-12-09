import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `ContentSnippetApp`, the content snippet record page (the form has its own, `ContentSnippetRecord`). */
export const useContentSnippetAppStyles = makeStyles({
    // The command bar above the form card.
    page: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalM,
    },
    summary: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalS,
    },
});
