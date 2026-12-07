/**
 * Formats a Dataverse date for display in the user's locale.
 *
 * @param iso - The ISO date string, or `null`.
 * @param withTime - Include the time.
 * @returns The formatted date, or an empty string.
 */
export function formatDate(iso: string | null, withTime = false): string {
    if (!iso) return '';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return withTime ? date.toLocaleString() : date.toLocaleDateString();
}
