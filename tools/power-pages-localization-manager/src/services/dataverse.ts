import { nextLinkToQuery } from '../core/odata';

/** Upper bound on pages followed, so a misbehaving next link can't loop forever. */
const MAX_PAGES = 200;

/**
 * Runs an OData query and follows `@odata.nextLink` until every row is read.
 *
 * @remarks
 * `dataverseAPI.queryData` is typed as returning only `value`; the next link is read defensively in case the
 * host passes it through. Without it, the first page (up to 5,000 rows) is returned.
 *
 * @param query - A relative query, for example `mspp_websites?$select=mspp_name`.
 * @returns All rows.
 */
export async function queryAll(query: string): Promise<Record<string, unknown>[]> {
    const rows: Record<string, unknown>[] = [];
    let next: string | null = query;
    for (let page = 0; next && page < MAX_PAGES; page += 1) {
        const result = (await window.dataverseAPI.queryData(next)) as {
            value: Record<string, unknown>[];
            '@odata.nextLink'?: string;
        };
        rows.push(...(result.value ?? []));
        const link = result['@odata.nextLink'];
        next = typeof link === 'string' ? nextLinkToQuery(link) : null;
    }
    return rows;
}

/**
 * Tells whether the PPTB host APIs are available (they're absent in a plain browser tab during `npm run dev`).
 *
 * @returns True inside PPTB.
 */
export function isHostAvailable(): boolean {
    return typeof window !== 'undefined' && !!window.toolboxAPI && !!window.dataverseAPI;
}
