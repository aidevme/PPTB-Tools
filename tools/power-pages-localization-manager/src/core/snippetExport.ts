import type { CellStatus, ContentSnippet, LanguageColumn, SiteLanguage, SnippetGroup, SnippetListView } from '../types';
import { languageStatus, neutralStatus, recordLanguageLabel, typeLabel } from './snippets';
import type { SheetCell } from './xlsx';

/** The text of each translation status, shared by the status badges and the export. */
export const CELL_STATUS_LABELS: Readonly<Record<CellStatus, string>> = {
    translated: 'Translated',
    inactive: 'Inactive',
    fallback: 'All languages',
    missing: 'Missing',
    none: '–',
};

/** The export's text for a language column the site doesn't use. */
export const NOT_ON_SITE_LABEL = 'Not on site';

/**
 * Formats an ISO date as local `yyyy-mm-dd hh:mm` for the export.
 *
 * @param iso - The ISO date, or `null`.
 * @returns The formatted date, or `null` when there's no valid date.
 */
export function exportDate(iso: string | null): string | null {
    if (!iso) return null;
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return null;
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Builds the export rows of the Records view: one row per record, with the columns of the list plus display name,
 * status and modified date.
 *
 * @param records - The records to export, in list order.
 * @param languages - All site languages, for the language labels.
 * @param siteName - The site name, for the Website column.
 * @returns The header row, then one row per record.
 */
export function recordExportRows(records: readonly ContentSnippet[], languages: readonly SiteLanguage[], siteName: string): SheetCell[][] {
    return [
        ['Name', 'Display name', 'Website', 'Content Snippet Language', 'Type', 'Value', 'Status', 'Modified on', 'Created on'],
        ...records.map((record) => [
            record.name,
            record.displayName,
            siteName,
            recordLanguageLabel(languages, record.languageId),
            typeLabel(record.type),
            record.value,
            record.isActive ? 'Active' : 'Inactive',
            exportDate(record.modifiedOn),
            exportDate(record.createdOn),
        ]),
    ];
}

/**
 * Builds the export rows of the Translation status view: one row per snippet name, with the status in the "All
 * languages" column and in every language column (culture codes as headers).
 *
 * @param groups - The snippet groups to export, in list order.
 * @param languageColumns - The language columns of the list.
 * @returns The header row, then one row per snippet name.
 */
export function statusExportRows(groups: readonly SnippetGroup[], languageColumns: readonly LanguageColumn[]): SheetCell[][] {
    return [
        ['Name', 'Display name', 'Type', 'All languages', ...languageColumns.map((column) => column.code), 'Modified on'],
        ...groups.map((group) => [
            group.name,
            group.displayName,
            typeLabel(group.type),
            neutralStatus(group) === 'none' ? null : CELL_STATUS_LABELS[neutralStatus(group)],
            ...languageColumns.map((column) =>
                column.siteLanguage ? CELL_STATUS_LABELS[languageStatus(group, column.siteLanguage.id)] : NOT_ON_SITE_LABEL,
            ),
            exportDate(group.modifiedOn),
        ]),
    ];
}

/**
 * Builds the export file name: site, view and date, with characters file systems reject replaced.
 *
 * @param siteName - The site name.
 * @param view - The list view being exported.
 * @param now - The export time (defaults to now).
 * @returns For example `Supplier Portal - content snippets - 2026-12-06.xlsx`.
 */
export function exportFileName(siteName: string, view: SnippetListView, now: Date = new Date()): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const label = view === 'records' ? 'content snippets' : 'translation status';
    const site = siteName.replace(/[<>:"/\\|?*\u0000-\u001F]/g, '_').trim() || 'site';
    return `${site} - ${label} - ${date}.xlsx`;
}
