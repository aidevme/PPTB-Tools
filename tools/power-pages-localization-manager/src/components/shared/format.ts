/**
 * Formats a Dataverse date for display in the user's locale.
 *
 * @param iso - The ISO date string, or `null`.
 * @param withTime - Include the time, in hours and minutes (for example `5/7/2026, 10:23 AM` in en-US).
 * @returns The formatted date, or an empty string.
 */
export function formatDate(iso: string | null, withTime = false): string {
    if (!iso) return '';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return withTime
        ? date.toLocaleString(undefined, { year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' })
        : date.toLocaleDateString();
}
