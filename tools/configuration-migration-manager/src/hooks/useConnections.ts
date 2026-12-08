import { useCallback, useEffect, useState } from 'react';
import { isHostAvailable, loadConnections } from '../services';
import type { ToolConnections } from '../types';

/** What {@link useConnections} returns. */
export interface ConnectionsState extends ToolConnections {
    /** True until the connections were read the first time. */
    isLoading: boolean;
    /** Reads the connections again. */
    refresh: () => Promise<void>;
}

const NONE: ToolConnections = { primary: null, secondary: null };

/**
 * Tracks the tool's PPTB connections: the primary one (the source) and the optional secondary one (the import target).
 * Reads them on mount and again whenever PPTB raises a `connection:*` event; outside PPTB both are `null`.
 *
 * @returns The connections and their loading state.
 */
export function useConnections(): ConnectionsState {
    const [connections, setConnections] = useState<ToolConnections>(NONE);
    const [isLoading, setIsLoading] = useState(true);

    const refresh = useCallback(async () => {
        if (!isHostAvailable()) {
            setIsLoading(false);
            return;
        }
        try {
            setConnections(await loadConnections());
        } catch (error) {
            console.error('Error reading the connections:', error);
            setConnections(NONE);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void refresh();
        if (!window.toolboxAPI?.events) return;
        const handler = (_event: unknown, payload: ToolBoxAPI.ToolBoxEventPayload) => {
            if (payload.event === 'connection:updated' || payload.event === 'connection:created' || payload.event === 'connection:deleted') {
                void refresh();
            }
        };
        window.toolboxAPI.events.on(handler);
        return () => window.toolboxAPI.events.off?.(handler);
    }, [refresh]);

    return { ...connections, isLoading, refresh };
}
