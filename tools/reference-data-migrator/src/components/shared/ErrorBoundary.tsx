import { Component, useMemo } from 'react';
import type { CSSProperties, ErrorInfo, ReactNode } from 'react';
import { webDarkTheme, webLightTheme } from '@fluentui/react-components';
import { useTheme } from '../../hooks';
import { useErrorBoundaryStyles } from '../../styles';

/** Props for {@link ErrorBoundary}. */
export interface ErrorBoundaryProps {
    /** The tree to protect. */
    children: ReactNode;
}

interface ErrorBoundaryState {
    error: Error | null;
    componentStack: string | null;
}

/** Props for {@link ErrorFallback}. */
interface ErrorFallbackProps {
    error: Error;
    componentStack: string | null;
}

/**
 * Plain-HTML error page: works without `FluentProvider`, so it also covers failures of the provider itself. It follows
 * the PPTB theme (`useTheme`) by setting the light or dark theme's values as the Fluent token CSS variables on its root.
 */
function ErrorFallback({ error, componentStack }: ErrorFallbackProps) {
    const styles = useErrorBoundaryStyles();
    const mode = useTheme();
    const themeVariables = useMemo(() => {
        const theme = mode === 'dark' ? webDarkTheme : webLightTheme;
        return Object.fromEntries(Object.entries(theme).map(([name, value]) => [`--${name}`, value])) as CSSProperties;
    }, [mode]);
    const details = [error.stack ?? String(error), componentStack ? `Component stack:${componentStack}` : ''].filter(Boolean).join('\n\n');
    return (
        <div className={styles.root} style={themeVariables} role="alert">
            <h1 className={styles.title}>Something went wrong</h1>
            <p className={styles.message}>{error.message || String(error)}</p>
            <pre className={styles.stack}>{details}</pre>
            <button type="button" className={styles.button} onClick={() => window.location.reload()}>
                Reload
            </button>
        </div>
    );
}

/**
 * Catches errors thrown while rendering the tool and shows the error message, the stack trace and a Reload button
 * instead of a blank page. The error is also written to the console.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
    state: ErrorBoundaryState = { error: null, componentStack: null };

    static getDerivedStateFromError(error: unknown): Partial<ErrorBoundaryState> {
        return { error: error instanceof Error ? error : new Error(String(error)) };
    }

    componentDidCatch(error: unknown, info: ErrorInfo): void {
        console.error('Reference Data Migrator crashed:', error, info.componentStack);
        this.setState({ componentStack: info.componentStack ?? null });
    }

    render(): ReactNode {
        const { error, componentStack } = this.state;
        return error ? <ErrorFallback error={error} componentStack={componentStack} /> : this.props.children;
    }
}
