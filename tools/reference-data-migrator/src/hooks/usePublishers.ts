import { listPublishers } from '../services';
import type { PublisherInfo } from '../types';
import { useLoadable, type Reloadable } from './useLoadable';

/** What {@link usePublishers} returns: the publishers, their loading state, and a way to read them again. */
export type Publishers = Reloadable<PublisherInfo[]>;

const NO_PUBLISHERS: PublisherInfo[] = [];

/**
 * The publishers of the source environment (PPTB's primary connection) that have a customization prefix, for the
 * Tables step's **By Publisher** dropdown, sorted by display name (see `listPublishers`). They're read once, the first
 * time `enabled` is true.
 *
 * @param enabled - False to wait before reading; true by default.
 * @returns The publishers, their state and `reload`.
 */
export function usePublishers(enabled = true): Publishers {
    return useLoadable(listPublishers, NO_PUBLISHERS, enabled);
}
