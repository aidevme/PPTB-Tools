import type { ContentSnippet, FieldChange, SiteLanguage, SnippetDraft, SnippetType } from '../types';
import { ALL_LANGUAGES_LABEL } from './languages';
import { diffSnippet, validateDraft } from './snippets';
import { EXCEL_CELL_MAX_LENGTH, TRUNCATION_MARK, type SheetCell } from './xlsx';

/** The headers an import workbook must have (matched case-insensitively), as Export to Excel writes them in the Records view. */
export const IMPORT_REQUIRED_HEADERS = ['Name', 'Content Snippet Language', 'Value'] as const;

/** A row the import skips, with the reason. */
export interface ImportIssue {
    /** The worksheet row number (the header is row 1). */
    row: number;
    /** The snippet name in the row, or an empty string when there's none. */
    name: string;
    /** Why the row is skipped. */
    message: string;
}

/** A row that creates a content snippet record: no record has its name and language yet. */
export interface ImportCreate {
    kind: 'create';
    /** The worksheet row number. */
    row: number;
    /** The values of the new record. */
    draft: SnippetDraft;
}

/** A row that updates the one record with its name and language. */
export interface ImportUpdate {
    kind: 'update';
    /** The worksheet row number. */
    row: number;
    /** The record as loaded; its `modifiedOn` is checked before the update. */
    original: ContentSnippet;
    /** The record's values after the update. */
    draft: SnippetDraft;
    /** The changed fields, for the before/after preview; only these columns are sent. */
    changes: FieldChange[];
}

/** One write of an import. */
export type ImportItem = ImportCreate | ImportUpdate;

/** What an import workbook would change on a site, for the preview. */
export interface ImportPlan {
    /** The writes, in worksheet row order. */
    items: ImportItem[];
    /** How many rows match a record that already has the same values. */
    unchanged: number;
    /** The rows that are skipped. */
    issues: ImportIssue[];
    /** How many non-empty data rows the worksheet has. */
    rowCount: number;
}

/** The result of {@link planImport}: a plan, or why the whole file can't be imported. */
export type ImportPlanResult = { ok: true; plan: ImportPlan } | { ok: false; error: string };

function cellText(cell: SheetCell | undefined): string {
    if (cell === null || cell === undefined) return '';
    return typeof cell === 'number' ? String(cell) : cell;
}

/**
 * Finds the site language a Content Snippet Language cell names: `All languages`, the language's display name as
 * exported, its culture code (`en-US`) or its LCID (`1033`). Matching ignores case.
 *
 * @param text - The cell text.
 * @param languages - All site languages.
 * @returns The language id, `null` for All languages, or `undefined` when no site language matches.
 */
export function importLanguageId(text: string, languages: readonly SiteLanguage[]): string | null | undefined {
    const wanted = text.trim().toLowerCase();
    if (wanted === ALL_LANGUAGES_LABEL.toLowerCase()) return null;
    const match = languages.find(
        (language) => language.displayName.trim().toLowerCase() === wanted || language.code.toLowerCase() === wanted || String(language.lcid) === wanted,
    );
    return match?.id;
}

/**
 * Plans an import from the rows of a workbook in the Records view's export format: each row is matched to the
 * record with the same name and language. A row with no matching record creates one; a row whose values differ
 * from its record updates the changed columns (name and language can't change); other rows are unchanged or skipped
 * with a reason. Website, Status, Modified on and Created on are not imported. Nothing is written here.
 *
 * Missing columns keep the record's value: without a Display name column the display name stays, and an empty or
 * missing Type keeps the record's type (`Text` for a new record). An empty Display name cell clears it, as Export
 * writes an empty cell for a record without one.
 *
 * @param rows - The worksheet rows (from `readXlsx`); the first non-empty row is the header.
 * @param snippets - Every snippet record of the site.
 * @param languages - All site languages.
 * @param siteName - The selected site's name; rows whose Website names another site are skipped.
 * @returns The plan, or an error when the header lacks a required column.
 */
export function planImport(
    rows: readonly (readonly SheetCell[])[],
    snippets: readonly ContentSnippet[],
    languages: readonly SiteLanguage[],
    siteName: string,
): ImportPlanResult {
    const headerIndex = rows.findIndex((row) => row.some((cell) => cellText(cell).trim() !== ''));
    if (headerIndex < 0) return { ok: false, error: 'The worksheet is empty.' };
    const headers = rows[headerIndex].map((cell) => cellText(cell).trim().toLowerCase());
    const column = (name: string) => headers.indexOf(name.toLowerCase());
    const missing = IMPORT_REQUIRED_HEADERS.filter((name) => column(name) < 0);
    if (missing.length > 0) {
        return {
            ok: false,
            error: `The first worksheet has no ${missing.map((name) => `'${name}'`).join(', ')} column. Import a workbook exported from the Records view.`,
        };
    }
    const nameColumn = column('Name');
    const languageColumn = column('Content Snippet Language');
    const valueColumn = column('Value');
    const displayNameColumn = column('Display name');
    const typeColumn = column('Type');
    const websiteColumn = column('Website');

    const plan: ImportPlan = { items: [], unchanged: 0, issues: [], rowCount: 0 };
    const seen = new Map<string, number>();

    for (let index = headerIndex + 1; index < rows.length; index++) {
        const cells = rows[index];
        if (!cells.some((cell) => cellText(cell).trim() !== '')) continue;
        plan.rowCount += 1;
        const row = index + 1;
        const name = cellText(cells[nameColumn]).trim();
        const skip = (message: string) => plan.issues.push({ row, name, message });

        const website = websiteColumn >= 0 ? cellText(cells[websiteColumn]).trim() : '';
        if (website && website !== siteName.trim()) {
            skip(`The row is for site '${website}', not '${siteName}'.`);
            continue;
        }
        const languageText = cellText(cells[languageColumn]).trim();
        if (!languageText) {
            skip(`Enter a language, or '${ALL_LANGUAGES_LABEL}'.`);
            continue;
        }
        const languageId = importLanguageId(languageText, languages);
        if (languageId === undefined) {
            skip(`The site has no language '${languageText}'.`);
            continue;
        }
        const typeText = typeColumn >= 0 ? cellText(cells[typeColumn]).trim().toLowerCase() : '';
        let type: SnippetType | undefined;
        if (typeText === 'text' || typeText === 'html') type = typeText;
        else if (typeText) {
            skip(`Unknown type '${cellText(cells[typeColumn]).trim()}'; use Text or HTML.`);
            continue;
        }
        const value = cellText(cells[valueColumn]);
        if (value.length >= EXCEL_CELL_MAX_LENGTH && value.endsWith(TRUNCATION_MARK)) {
            skip('The value was cut at Excel’s cell limit when it was exported; importing it would lose text.');
            continue;
        }
        const displayName = displayNameColumn >= 0 ? cellText(cells[displayNameColumn]) : undefined;

        const key = `${name}\u0000${languageId ?? ''}`;
        const earlier = seen.get(key);
        if (earlier !== undefined) {
            skip(`Row ${earlier} has the same name and language.`);
            continue;
        }

        const matches = snippets.filter((snippet) => snippet.name === name && snippet.languageId === languageId);
        if (matches.length > 1) {
            skip(`${matches.length} records have this name and language; update them in the list instead.`);
            continue;
        }
        const original = matches[0];
        const draft: SnippetDraft = {
            name,
            displayName: displayName ?? original?.displayName ?? '',
            type: type ?? original?.type ?? 'text',
            value,
            languageId,
        };
        const errors = validateDraft(draft);
        const firstError = errors.name ?? errors.displayName ?? errors.value;
        if (firstError) {
            const field = errors.name ? 'Name' : errors.displayName ? 'Display name' : 'Value';
            skip(`${field}: ${firstError}`);
            continue;
        }
        seen.set(key, row);

        if (!original) {
            plan.items.push({ kind: 'create', row, draft });
            continue;
        }
        const changes = diffSnippet(original, draft);
        if (changes.length === 0) plan.unchanged += 1;
        else plan.items.push({ kind: 'update', row, original, draft, changes });
    }
    return { ok: true, plan };
}
