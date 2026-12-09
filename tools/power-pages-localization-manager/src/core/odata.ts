/**
 * Escapes a string for use inside single quotes in an OData query.
 *
 * @param value - The raw string.
 * @returns The string with single quotes doubled.
 */
export function escapeODataString(value: string): string {
    return value.replace(/'/g, "''");
}

/**
 * Converts an `@odata.nextLink` URL into the relative query `dataverseAPI.queryData` expects.
 *
 * @param nextLink - The absolute next-page URL, for example
 * `https://org.crm.dynamics.com/api/data/v9.2/mspp_contentsnippets?$select=...&$skiptoken=...`.
 * @returns The part after the Web API version segment, for example `mspp_contentsnippets?$select=...`, or `null`
 * when the URL doesn't contain one.
 */
export function nextLinkToQuery(nextLink: string): string | null {
    const match = /\/api\/data\/v\d+(?:\.\d+)*\/(.+)$/i.exec(nextLink);
    return match ? match[1] : null;
}

/**
 * Checks whether a string is a GUID, so it can be placed in a query without quoting.
 *
 * @param value - The candidate.
 * @returns True for a GUID such as `00000000-0000-0000-0000-000000000000`.
 */
export function isGuid(value: string): boolean {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
