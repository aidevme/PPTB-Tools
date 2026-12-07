import { useEffect, useState } from 'react';

/**
 * Reveals the page's sections one after another: a section is shown once every section before it has finished
 * loading for the first time. Once shown, a section stays shown, so a later reload (Refresh) doesn't hide it again.
 * A new `resetKey` (for example another connection) starts over.
 *
 * @param settled - For each section in page order, whether it has finished loading (loaded or failed) right now.
 * @param resetKey - Starts over when it changes.
 * @returns How many sections after the first to show: section `i + 1` is shown when the result is greater than `i`.
 */
export function useStagedReveal(settled: readonly boolean[], resetKey: unknown): number {
    const [state, setState] = useState<{ key: unknown; revealed: number }>({ key: resetKey, revealed: 0 });
    // Another key: start over (set during render, so the old sections never show for the new key).
    const current = state.key === resetKey ? state : { key: resetKey, revealed: 0 };
    if (current !== state) setState(current);

    let next = current.revealed;
    while (next < settled.length && settled[next]) next++;
    useEffect(() => {
        if (next > current.revealed) setState({ key: resetKey, revealed: next });
    }, [next, current.revealed, resetKey]);

    return next;
}
