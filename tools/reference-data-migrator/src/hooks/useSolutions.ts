import { listSolutions } from '../services';
import type { SolutionInfo } from '../types';
import { useLoadable, type Reloadable } from './useLoadable';

/** What {@link useSolutions} returns: the solutions, their loading state, and a way to read them again. */
export type Solutions = Reloadable<SolutionInfo[]>;

const NO_SOLUTIONS: SolutionInfo[] = [];

/**
 * The visible solutions of the source environment (PPTB's primary connection), for the Tables step's **By Solution**
 * dropdown, sorted by display name and each with its table count (see `listSolutions`). They're read once, the first
 * time `enabled` is true.
 *
 * @param enabled - False to wait before reading; true by default.
 * @returns The solutions, their state and `reload`.
 */
export function useSolutions(enabled = true): Solutions {
    return useLoadable(listSolutions, NO_SOLUTIONS, enabled);
}
