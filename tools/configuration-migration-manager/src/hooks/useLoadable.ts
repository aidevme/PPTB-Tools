import { useCallback, useEffect, useRef, useState } from 'react';

/** Data read from Dataverse, with its loading state and the error when reading failed. */
export interface Loadable<T> {
    data: T;
    loading: boolean;
    error: string | null;
}

/** What {@link useLoadable} returns: the data and a way to read it again. */
export interface Reloadable<T> extends Loadable<T> {
    /** Reads the data again. */
    reload: () => void;
}

function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

/**
 * Reads data once, the first time `enabled` is true, and again on `reload()`. A response that arrives after a newer
 * read started is ignored. On failure the data falls back to `empty` and the error is kept.
 *
 * @param load - Reads the data.
 * @param empty - The data before the first read and after a failed one.
 * @param enabled - False to wait, for example until the wizard leaves its start step.
 * @returns The data, its state and `reload`.
 */
export function useLoadable<T>(load: () => Promise<T>, empty: T, enabled: boolean): Reloadable<T> {
    const [state, setState] = useState<Loadable<T>>({ data: empty, loading: false, error: null });
    const run = useRef(0);
    const started = useRef(false);
    const loadRef = useRef(load);
    loadRef.current = load;
    const emptyRef = useRef(empty);

    const reload = useCallback(() => {
        const current = ++run.current;
        started.current = true;
        setState((s) => ({ ...s, loading: true, error: null }));
        loadRef
            .current()
            .then((data) => {
                if (current === run.current) setState({ data, loading: false, error: null });
            })
            .catch((error: unknown) => {
                if (current === run.current) setState({ data: emptyRef.current, loading: false, error: messageOf(error) });
            });
    }, []);

    useEffect(() => {
        if (enabled && !started.current) reload();
    }, [enabled, reload]);

    return { ...state, reload };
}
