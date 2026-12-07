import { useCallback, useEffect, useRef, useState } from 'react';
import { toFriendlyMessage } from '../core/errors';
import { isHostAvailable, loadEnvironmentLanguages, notify } from '../services';
import type { EnvironmentLanguage } from '../types';

/** Load state shared by the data hooks. */
export type LoadStatus = 'idle' | 'loading' | 'loaded' | 'error';

/** What {@link useEnvironmentLanguages} returns. */
export interface EnvironmentLanguagesState {
    status: LoadStatus;
    languages: EnvironmentLanguage[];
    warnings: string[];
    error: string | null;
    /** Reloads the list. */
    reload: () => void;
}

/**
 * Loads the languages enabled in the connected environment, on mount and whenever the connection changes
 * (FR-01, FR-06). Without a connection it stays `idle` and makes no call (FR-07).
 *
 * @param connection - The active PPTB connection.
 * @returns The load state and a `reload` callback.
 */
export function useEnvironmentLanguages(connection: ToolBoxAPI.Connection | null): EnvironmentLanguagesState {
    const [status, setStatus] = useState<LoadStatus>('idle');
    const [languages, setLanguages] = useState<EnvironmentLanguage[]>([]);
    const [warnings, setWarnings] = useState<string[]>([]);
    const [error, setError] = useState<string | null>(null);
    const requestId = useRef(0);
    const connectionKey = connection ? `${connection.id}|${connection.url}` : null;

    const load = useCallback(async () => {
        const id = ++requestId.current;
        setLanguages([]);
        setWarnings([]);
        setError(null);
        if (!connectionKey || !isHostAvailable()) {
            setStatus('idle');
            return;
        }
        setStatus('loading');
        try {
            const result = await loadEnvironmentLanguages();
            if (id !== requestId.current) return;
            setLanguages(result.languages);
            setWarnings(result.warnings);
            setStatus('loaded');
        } catch (caught) {
            if (id !== requestId.current) return;
            console.error('Error loading the environment languages:', caught);
            const message = toFriendlyMessage(caught);
            setError(message);
            setStatus('error');
            notify('error', "Couldn't load the environment languages", message);
        }
    }, [connectionKey]);

    useEffect(() => {
        void load();
    }, [load]);

    return { status, languages, warnings, error, reload: () => void load() };
}
