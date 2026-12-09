import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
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

/** Plain-HTML error page: works without `FluentProvider`, so it also covers failures of the provider itself. */
function ErrorFallback({ error, componentStack }: ErrorFallbackProps) {
    const styles = useErrorBoundaryStyles();
    const details = [error.stack ?? String(error), componentStack ? `Component stack:${componentStack}` : ''].filter(Boolean).join('\n\n');
    return (
        <div className={styles.root} role="alert">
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
        console.error('Power Pages Localization Manager crashed:', error, info.componentStack);
        this.setState({ componentStack: info.componentStack ?? null });
    }

    render(): ReactNode {
        const { error, componentStack } = this.state;
        return error ? <ErrorFallback error={error} componentStack={componentStack} /> : this.props.children;
    }
}
