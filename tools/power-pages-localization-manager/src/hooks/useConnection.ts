import { useCallback, useEffect, useRef, useState } from 'react';
import { notify } from '../services';

/**
 * Tracks the active PPTB Dataverse connection. Reads it once on mount and again whenever PPTB raises a
 * `connection:*` event; in standalone dev mode (no `window.toolboxAPI`) it resolves to `null`. Shows a PPTB
 * notification naming the environment when the tool connects, and again when the connection changes.
 */
export function useConnection() {
    const [connection, setConnection] = useState<ToolBoxAPI.Connection | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    // The connection the last notification was shown for, so re-reads of the same connection stay quiet.
    const notifiedId = useRef<string | null>(null);

    const refreshConnection = useCallback(async () => {
        if (!window.toolboxAPI) {
            setIsLoading(false);
            return;
        }
        try {
            setConnection(await window.toolboxAPI.connections.getActiveConnection());
        } catch (error) {
            console.error('Error reading the active connection:', error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void refreshConnection();
        if (!window.toolboxAPI?.events) return;
        const handler = (_event: unknown, payload: ToolBoxAPI.ToolBoxEventPayload) => {
            if (payload.event === 'connection:updated' || payload.event === 'connection:created' || payload.event === 'connection:deleted') {
                void refreshConnection();
            }
        };
        window.toolboxAPI.events.on(handler);
        return () => window.toolboxAPI.events.off?.(handler);
    }, [refreshConnection]);

    useEffect(() => {
        if (!connection || connection.id === notifiedId.current) return;
        notifiedId.current = connection.id;
        notify('success', 'Connected', `Power Pages Localization Manager is connected to: ${connection.name}`);
    }, [connection]);

    return { connection, isLoading, refreshConnection };
}
