import { makeStyles } from '@fluentui/react-components';

/**
 * Styles for `ErrorBoundary`'s fallback. Literal values rather than Fluent tokens: the fallback renders outside
 * `FluentProvider` (which defines the token CSS variables), so it still shows when the provider itself fails.
 */
export const useErrorBoundaryStyles = makeStyles({
    root: {
        padding: '20px',
        fontFamily: "'Segoe UI', 'Segoe UI Web (West European)', -apple-system, BlinkMacSystemFont, Roboto, 'Helvetica Neue', sans-serif",
        fontSize: '14px',
        color: '#242424',
        backgroundColor: '#ffffff',
    },
    title: {
        margin: '0 0 8px',
        fontSize: '20px',
        fontWeight: 600,
        color: '#b10e1c',
    },
    message: {
        margin: '0 0 12px',
        fontWeight: 600,
    },
    stack: {
        margin: '0 0 12px',
        padding: '12px',
        maxHeight: '50vh',
        overflow: 'auto',
        whiteSpace: 'pre-wrap',
        overflowWrap: 'anywhere',
        fontFamily: 'Consolas, "Courier New", monospace',
        fontSize: '12px',
        backgroundColor: '#f5f5f5',
        border: '1px solid #e0e0e0',
        borderRadius: '4px',
    },
    button: {
        padding: '6px 16px',
        fontFamily: 'inherit',
        fontSize: '14px',
        fontWeight: 600,
        color: '#ffffff',
        backgroundColor: '#0f6cbd',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer',
    },
});
