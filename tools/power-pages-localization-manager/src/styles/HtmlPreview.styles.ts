import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `HtmlPreview`. */
export const useHtmlPreviewStyles = makeStyles({
    frame: {
        width: '100%',
        minHeight: '200px',
        border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke1}`,
        borderRadius: tokens.borderRadiusMedium,
        // Site HTML is designed for a light page; keep the preview neutral in both themes.
        backgroundColor: '#ffffff',
    },
});
