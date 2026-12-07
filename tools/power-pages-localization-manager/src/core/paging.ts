/** The page sizes the snippet list offers. */
export const PAGE_SIZES = [10, 25, 50, 100] as const;

/** The default page size of the snippet list. */
export const DEFAULT_PAGE_SIZE = 25;

/** One page of a list, from {@link paginate}. */
export interface Page<T> {
    /** The items on the page. */
    items: T[];
    /** The zero-based page index, clamped to the existing pages. */
    pageIndex: number;
    /** The number of pages; at least 1, also for an empty list. */
    pageCount: number;
    /** One-based position of the first item on the page; 0 for an empty list. */
    start: number;
    /** One-based position of the last item on the page; 0 for an empty list. */
    end: number;
    /** The total number of items. */
    total: number;
}

/**
 * Cuts one page out of a list. A page index past the end (for example after a filter shrank the list) is clamped
 * to the last page.
 *
 * @param items - The whole list, already filtered and sorted.
 * @param pageIndex - The requested zero-based page index.
 * @param pageSize - Items per page; values below 1 count as 1.
 * @returns The page.
 */
export function paginate<T>(items: readonly T[], pageIndex: number, pageSize: number): Page<T> {
    const size = Math.max(1, Math.floor(pageSize));
    const total = items.length;
    const pageCount = Math.max(1, Math.ceil(total / size));
    const index = Math.min(Math.max(0, Math.floor(pageIndex)), pageCount - 1);
    const from = index * size;
    const pageItems = items.slice(from, from + size);
    return {
        items: pageItems,
        pageIndex: index,
        pageCount,
        start: total === 0 ? 0 : from + 1,
        end: from + pageItems.length,
        total,
    };
}
