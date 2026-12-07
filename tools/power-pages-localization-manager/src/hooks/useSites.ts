import { useCallback, useEffect, useRef, useState } from 'react';
import { toFriendlyMessage } from '../core/errors';
import { isHostAvailable, loadSites, notify, readLastSite, saveLastSite } from '../services';
import type { Site } from '../types';
import type { LoadStatus } from './useEnvironmentLanguages';

/** What {@link useSites} returns. */
export interface SitesState {
    status: LoadStatus;
    sites: Site[];
    error: string | null;
    /** The selected site, or `null`. */
    selectedSite: Site | null;
    /** Selects a site and remembers it for the connection (FR-24). */
    selectSite: (siteId: string) => void;
    /** Reloads the site list, keeping the selection when the site still exists. */
    reload: () => void;
}

/**
 * Loads the Power Pages sites of the environment and tracks the selected one (FR-20, FR-24).
 *
 * @param connection - The active PPTB connection.
 * @returns The sites, the selection and callbacks.
 */
export function useSites(connection: ToolBoxAPI.Connection | null): SitesState {
    const [status, setStatus] = useState<LoadStatus>('idle');
    const [sites, setSites] = useState<Site[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const requestId = useRef(0);
    const connectionId = connection?.id ?? null;

    const load = useCallback(
        async (keepSelection: boolean) => {
            const id = ++requestId.current;
            setError(null);
            if (!connectionId || !isHostAvailable()) {
                setSites([]);
                setSelectedId(null);
                setStatus('idle');
                return;
            }
            setStatus('loading');
            try {
                const [loaded, lastSite] = await Promise.all([loadSites(), readLastSite(connectionId)]);
                if (id !== requestId.current) return;
                setSites(loaded);
                setSelectedId((current) => {
                    const preferred = keepSelection && current ? current : lastSite;
                    if (preferred && loaded.some((site) => site.id === preferred)) return preferred;
                    return loaded.length === 1 ? loaded[0].id : null;
                });
                setStatus('loaded');
            } catch (caught) {
                if (id !== requestId.current) return;
                console.error('Error loading the Power Pages sites:', caught);
                const message = toFriendlyMessage(caught);
                setSites([]);
                setError(message);
                setStatus('error');
                notify('error', "Couldn't load the Power Pages sites", message);
            }
        },
        [connectionId],
    );

    useEffect(() => {
        setSelectedId(null);
        void load(false);
    }, [load]);

    const selectSite = useCallback(
        (siteId: string) => {
            setSelectedId(siteId);
            if (connectionId) void saveLastSite(connectionId, siteId);
        },
        [connectionId],
    );

    return {
        status,
        sites,
        error,
        selectedSite: sites.find((site) => site.id === selectedId) ?? null,
        selectSite,
        reload: () => void load(true),
    };
}
