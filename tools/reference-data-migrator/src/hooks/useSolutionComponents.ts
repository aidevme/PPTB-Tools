import type { Loadable } from './useLoadable';

/** What {@link useSolutionComponents} returns: the tables of each selected solution. */
export interface SolutionComponents extends Loadable<ReadonlyMap<string, ReadonlySet<string>>> {
    /** Reads the components of the given solutions again. */
    reload: () => void;
}

/**
 * The table components of the selected solutions (`solutioncomponent` records of component type 1), as the table
 * metadata IDs of each solution, keyed by solution ID.
 *
 * Placeholder: not implemented yet and not used. It returns no components; the solutions' tables are still read by
 * `useSchemaBuilder` (through `getSolutionTableIds`).
 *
 * @param solutionIds - The selected solutions.
 * @returns The tables per solution (empty for now).
 */
export function useSolutionComponents(solutionIds: readonly string[]): SolutionComponents {
    void solutionIds;
    return { data: new Map(), loading: false, error: null, reload: () => undefined };
}
