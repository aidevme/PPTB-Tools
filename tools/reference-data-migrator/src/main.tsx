import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { FluentProvider, webDarkTheme, webLightTheme } from '@fluentui/react-components';
import { App, ErrorBoundary } from './components';
import { useTheme } from './hooks';
import './index.css';

/** Wraps `<App>` in a `FluentProvider` that follows the PPTB theme. */
function Root() {
    const mode = useTheme();
    const theme = mode === 'dark' ? webDarkTheme : webLightTheme;

    // FluentProvider only paints its own element; mirror the theme background onto <html>/<body>.
    useEffect(() => {
        document.documentElement.style.backgroundColor = theme.colorNeutralBackground1;
        document.body.style.backgroundColor = theme.colorNeutralBackground1;
    }, [theme]);

    return (
        <FluentProvider theme={theme} style={{ minHeight: '100vh' }}>
            <App />
        </FluentProvider>
    );
}

const rootElement = document.getElementById('root');
if (rootElement) {
    createRoot(rootElement).render(
        <StrictMode>
            <ErrorBoundary>
                <Root />
            </ErrorBoundary>
        </StrictMode>,
    );
} else {
    console.error('Root element not found. Make sure the HTML contains <div id="root"></div>');
}
