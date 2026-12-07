import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `ContentSnippetFormToolbar`: a raised command bar, like the one on model-driven app forms. */
export const useContentSnippetFormToolbarStyles = makeStyles({
    root: {
        padding: `${tokens.spacingVerticalXXS} ${tokens.spacingHorizontalXS}`,
        borderRadius: tokens.borderRadiusLarge,
        backgroundColor: tokens.colorNeutralBackground1,
        border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
        boxShadow: tokens.shadow4,
    },
    // The Delete button turns red when it's enabled.
    danger: {
        color: tokens.colorPaletteRedForeground1,
        ':hover': {
            color: tokens.colorPaletteRedForeground1,
        },
    },
});
