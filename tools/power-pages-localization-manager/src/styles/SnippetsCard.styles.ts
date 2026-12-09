import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `SnippetsCard`. */
export const useSnippetsCardStyles = makeStyles({
    // The document icon in a brand-tinted circle, left of the title (like the Environment languages card).
    headerIcon: {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '40px',
        height: '40px',
        borderRadius: tokens.borderRadiusCircular,
        backgroundColor: tokens.colorBrandBackground2,
        color: tokens.colorBrandForeground2,
        fontSize: '22px',
    },
    titleRow: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
        flexWrap: 'wrap',
    },
    hint: {
        color: tokens.colorNeutralForeground3,
    },
    body: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalM,
    },
    centered: {
        display: 'flex',
        justifyContent: 'center',
        padding: tokens.spacingVerticalXL,
    },
});
