import { useEffect, useState } from 'react';

/** The PPTB theme. */
export type ThemeMode = 'light' | 'dark';

/**
 * Reads the PPTB theme once on mount and again when PPTB raises `settings:updated` (FR-11). Defaults to light
 * outside PPTB.
 *
 * @returns The current theme.
 */
export function useTheme(): ThemeMode {
    const [mode, setMode] = useState<ThemeMode>('light');

    useEffect(() => {
        if (!window.toolboxAPI) return;
        const read = () =>
            window.toolboxAPI.utils
                .getCurrentTheme()
                .then((current) => setMode(current === 'dark' ? 'dark' : 'light'))
                .catch(() => setMode('light'));
        void read();
        if (!window.toolboxAPI.events) return;
        const handler = (_event: unknown, payload: ToolBoxAPI.ToolBoxEventPayload) => {
            try {
                if (payload.event === 'settings:updated') void read();
            } catch (error) {
                console.error('Error handling a PPTB event:', error);
            }
        };
        window.toolboxAPI.events.on(handler);
        return () => window.toolboxAPI.events.off?.(handler);
    }, []);

    return mode;
}
