import { makeStyles, tokens } from '@fluentui/react-components';

/**
 * Styles for `ErrorBoundary`'s fallback, in Fluent tokens. The fallback renders outside `FluentProvider` (so it still
 * shows when the provider itself fails), so it defines the token CSS variables on its own root element from the
 * light or dark theme that matches the PPTB theme.
 */
export const useErrorBoundaryStyles = makeStyles({
    root: {
        boxSizing: 'border-box',
        minHeight: '100vh',
        padding: '20px',
        fontFamily: tokens.fontFamilyBase,
        fontSize: tokens.fontSizeBase300,
        color: tokens.colorNeutralForeground1,
        backgroundColor: tokens.colorNeutralBackground1,
    },
    title: {
        margin: '0 0 8px',
        fontSize: tokens.fontSizeBase500,
        fontWeight: tokens.fontWeightSemibold,
        color: tokens.colorPaletteRedForeground1,
    },
    message: {
        margin: '0 0 12px',
        fontWeight: tokens.fontWeightSemibold,
    },
    stack: {
        margin: '0 0 12px',
        padding: '12px',
        maxHeight: '50vh',
        overflow: 'auto',
        whiteSpace: 'pre-wrap',
        overflowWrap: 'anywhere',
        fontFamily: tokens.fontFamilyMonospace,
        fontSize: tokens.fontSizeBase200,
        color: tokens.colorNeutralForeground1,
        backgroundColor: tokens.colorNeutralBackground3,
        border: `1px solid ${tokens.colorNeutralStroke1}`,
        borderRadius: tokens.borderRadiusMedium,
    },
    button: {
        padding: '6px 16px',
        fontFamily: 'inherit',
        fontSize: tokens.fontSizeBase300,
        fontWeight: tokens.fontWeightSemibold,
        color: tokens.colorNeutralForegroundOnBrand,
        backgroundColor: tokens.colorBrandBackground,
        border: 'none',
        borderRadius: tokens.borderRadiusMedium,
        cursor: 'pointer',
        ':hover': {
            backgroundColor: tokens.colorBrandBackgroundHover,
        },
    },
});
