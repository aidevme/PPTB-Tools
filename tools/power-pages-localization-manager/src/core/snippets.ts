import type {
    CellStatus,
    ContentSnippet,
    FieldChange,
    SiteLanguage,
    SnippetDraft,
    SnippetFilters,
    SnippetGroup,
    SnippetRecordSortColumn,
    SnippetSortColumn,
    SnippetType,
} from '../types';
import { ALL_LANGUAGES_LABEL } from './languages';

/** `SnippetFilters.language` value for records with no language ("All languages"). */
export const NEUTRAL_LANGUAGE_FILTER = '__neutral__';

/** `mspp_type` option values (global choice `mspp_contentsnippet_mspp_type`). */
export const SNIPPET_TYPE_CODES: Readonly<Record<SnippetType, number>> = { text: 756150000, html: 756150001 };

/** Maximum length of `mspp_name`. */
export const SNIPPET_NAME_MAX_LENGTH = 100;
/** Maximum length of `mspp_display_name`. */
export const SNIPPET_DISPLAY_NAME_MAX_LENGTH = 250;
/** Maximum length of `mspp_value`. */
export const SNIPPET_VALUE_MAX_LENGTH = 1048576;

/** Columns selected when reading `mspp_contentsnippet`. */
export const SNIPPET_COLUMNS = [
    'mspp_contentsnippetid',
    'mspp_name',
    'mspp_display_name',
    'mspp_type',
    'mspp_value',
    '_mspp_contentsnippetlanguageid_value',
    'statecode',
    'mspp_modifiedon',
    'mspp_createdon',
] as const;

/** Default filters: everything active, nothing narrowed. */
export const DEFAULT_SNIPPET_FILTERS: SnippetFilters = {
    search: '',
    missingOnly: false,
    missingLanguageId: null,
    type: 'all',
    showInactive: false,
    language: 'any',
};

/**
 * Converts an `mspp_type` option value to a {@link SnippetType}.
 *
 * @param code - The option value; anything other than HTML is treated as Text (the column's default).
 * @returns The snippet type.
 */
export function snippetTypeFromCode(code: unknown): SnippetType {
    return Number(code) === SNIPPET_TYPE_CODES.html ? 'html' : 'text';
}

/**
 * Maps an `mspp_contentsnippet` row returned by the Web API to a {@link ContentSnippet}.
 *
 * @param row - The row, with the columns in {@link SNIPPET_COLUMNS}.
 * @returns The snippet.
 */
export function mapSnippetRow(row: Record<string, unknown>): ContentSnippet {
    const languageId = row._mspp_contentsnippetlanguageid_value;
    return {
        id: String(row.mspp_contentsnippetid ?? ''),
        name: String(row.mspp_name ?? ''),
        displayName: typeof row.mspp_display_name === 'string' && row.mspp_display_name ? row.mspp_display_name : null,
        type: snippetTypeFromCode(row.mspp_type),
        value: typeof row.mspp_value === 'string' ? row.mspp_value : '',
        languageId: typeof languageId === 'string' && languageId ? languageId.toLowerCase() : null,
        isActive: Number(row.statecode ?? 0) === 0,
        modifiedOn: typeof row.mspp_modifiedon === 'string' ? row.mspp_modifiedon : null,
        createdOn: typeof row.mspp_createdon === 'string' ? row.mspp_createdon : null,
    };
}

/** Prefers active versions, then the most recently modified one. */
function preferVersion(current: ContentSnippet | undefined, candidate: ContentSnippet): ContentSnippet {
    if (!current) return candidate;
    if (current.isActive !== candidate.isActive) return candidate.isActive ? candidate : current;
    return (candidate.modifiedOn ?? '') > (current.modifiedOn ?? '') ? candidate : current;
}

/**
 * Groups snippet records by name.
 *
 * @param snippets - All snippet records of a site.
 * @param defaultLanguageId - The site's default language, used to pick the representative version (display name
 * and type of the row).
 * @returns One group per name, sorted by name.
 */
export function groupSnippets(snippets: readonly ContentSnippet[], defaultLanguageId: string | null = null): SnippetGroup[] {
    const byName = new Map<string, ContentSnippet[]>();
    for (const snippet of snippets) {
        const list = byName.get(snippet.name);
        if (list) list.push(snippet);
        else byName.set(snippet.name, [snippet]);
    }

    const groups: SnippetGroup[] = [];
    for (const [name, versions] of byName) {
        let neutral: ContentSnippet | undefined;
        const byLanguage: Record<string, ContentSnippet> = {};
        let modifiedOn: string | null = null;
        for (const version of versions) {
            if (version.languageId === null) neutral = preferVersion(neutral, version);
            else byLanguage[version.languageId] = preferVersion(byLanguage[version.languageId], version);
            if (version.modifiedOn && (!modifiedOn || version.modifiedOn > modifiedOn)) modifiedOn = version.modifiedOn;
        }
        const representative =
            (defaultLanguageId ? byLanguage[defaultLanguageId] : undefined) ?? neutral ?? versions.find((version) => version.isActive) ?? versions[0];
        groups.push({
            name,
            displayName: representative.displayName,
            type: representative.type,
            neutral: neutral ?? null,
            byLanguage,
            versions,
            modifiedOn,
            hasActive: versions.some((version) => version.isActive),
        });
    }
    return groups.sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Works out the status of one site language for a snippet group.
 *
 * @param group - The snippet group.
 * @param languageId - The site language id.
 * @returns `translated`, `inactive`, `fallback` (covered by an active "All languages" version) or `missing`.
 */
export function languageStatus(group: SnippetGroup, languageId: string): CellStatus {
    const version = group.byLanguage[languageId];
    if (version) return version.isActive ? 'translated' : 'inactive';
    if (group.neutral?.isActive) return 'fallback';
    return 'missing';
}

/**
 * Works out the status of the "All languages" column for a snippet group.
 *
 * @param group - The snippet group.
 * @returns `translated`, `inactive` or `none`.
 */
export function neutralStatus(group: SnippetGroup): CellStatus {
    if (!group.neutral) return 'none';
    return group.neutral.isActive ? 'translated' : 'inactive';
}

/**
 * Lists the site languages a group has no version for and no active "All languages" version covers.
 *
 * @param group - The snippet group.
 * @param languages - The site's languages.
 * @returns The missing languages.
 */
export function missingLanguages(group: SnippetGroup, languages: readonly SiteLanguage[]): SiteLanguage[] {
    return languages.filter((language) => languageStatus(group, language.id) === 'missing');
}

/**
 * Lists the site languages a group has no version for at all (missing or only covered by the fallback), which are
 * the possible targets for creating a translation.
 *
 * @param group - The snippet group.
 * @param languages - The site's languages.
 * @returns The languages without a version.
 */
export function languagesWithoutVersion(group: SnippetGroup, languages: readonly SiteLanguage[]): SiteLanguage[] {
    return languages.filter((language) => !group.byLanguage[language.id]);
}

/**
 * Applies the list filters.
 *
 * @param groups - The snippet groups.
 * @param filters - The filters.
 * @param languages - The site's languages (for the missing filters).
 * @returns The groups that pass every filter, in the same order.
 */
export function filterGroups(groups: readonly SnippetGroup[], filters: SnippetFilters, languages: readonly SiteLanguage[]): SnippetGroup[] {
    const search = filters.search.trim().toLowerCase();
    return groups.filter((group) => {
        if (!filters.showInactive && !group.hasActive) return false;
        if (filters.type !== 'all' && group.type !== filters.type) return false;
        if (filters.missingLanguageId && languageStatus(group, filters.missingLanguageId) !== 'missing') return false;
        if (filters.missingOnly && missingLanguages(group, languages).length === 0) return false;
        if (search) {
            const haystacks = [group.name, group.displayName ?? '', ...group.versions.map((version) => version.value)];
            if (!haystacks.some((text) => text.toLowerCase().includes(search))) return false;
        }
        return true;
    });
}

/**
 * Sorts snippet groups.
 *
 * @param groups - The groups to sort (not mutated).
 * @param column - The column to sort by.
 * @param direction - `ascending` or `descending`.
 * @returns A new sorted array; ties fall back to the name.
 */
export function sortGroups(groups: readonly SnippetGroup[], column: SnippetSortColumn, direction: 'ascending' | 'descending'): SnippetGroup[] {
    const factor = direction === 'ascending' ? 1 : -1;
    return [...groups].sort((a, b) => {
        let result = 0;
        if (column === 'type') result = a.type.localeCompare(b.type);
        else if (column === 'modifiedOn') result = (a.modifiedOn ?? '').localeCompare(b.modifiedOn ?? '');
        if (result === 0) result = a.name.localeCompare(b.name);
        return result * factor;
    });
}

/** Counts shown in the list summary. */
export interface SnippetSummary {
    /** Number of distinct snippet names. */
    names: number;
    /** Number of records. */
    records: number;
    /** Number of `missing` cells per site language id. */
    missingByLanguage: Record<string, number>;
}

/**
 * Summarizes the snippet groups for the list header.
 *
 * @param groups - The groups (normally the unfiltered list, without all-inactive rows).
 * @param languages - The site's languages.
 * @returns The counts.
 */
export function summarize(groups: readonly SnippetGroup[], languages: readonly SiteLanguage[]): SnippetSummary {
    const missingByLanguage: Record<string, number> = {};
    for (const language of languages) missingByLanguage[language.id] = 0;
    let records = 0;
    for (const group of groups) {
        records += group.versions.length;
        for (const language of languages) {
            if (languageStatus(group, language.id) === 'missing') missingByLanguage[language.id] += 1;
        }
    }
    return { names: groups.length, records, missingByLanguage };
}

/**
 * Finds an existing record with the same name and language, which a create must not duplicate.
 *
 * @param snippets - All snippet records of the site.
 * @param name - The name to check (trimmed, case sensitive like `mspp_name` lookups).
 * @param languageId - The language; `null` for language neutral.
 * @param excludeId - A record to ignore (the one being edited).
 * @returns The conflicting record, or `undefined`.
 */
export function findDuplicate(
    snippets: readonly ContentSnippet[],
    name: string,
    languageId: string | null,
    excludeId?: string,
): ContentSnippet | undefined {
    const trimmed = name.trim();
    return snippets.find((snippet) => snippet.id !== excludeId && snippet.name === trimmed && snippet.languageId === languageId);
}

/**
 * Checks whether a name is used by any record (in any language).
 *
 * @param snippets - All snippet records of the site.
 * @param name - The name to check.
 * @returns True when at least one record has the name.
 */
export function nameExists(snippets: readonly ContentSnippet[], name: string): boolean {
    const trimmed = name.trim();
    return snippets.some((snippet) => snippet.name === trimmed);
}

/** Validation messages for a draft, keyed by field; empty when the draft is valid. */
export type DraftErrors = Partial<Record<'name' | 'displayName' | 'value', string>>;

/**
 * Validates a snippet draft against the column limits.
 *
 * @param draft - The draft.
 * @returns The validation messages.
 */
export function validateDraft(draft: SnippetDraft): DraftErrors {
    const errors: DraftErrors = {};
    const name = draft.name.trim();
    if (!name) errors.name = 'Enter a name.';
    else if (name.length > SNIPPET_NAME_MAX_LENGTH) errors.name = `Use at most ${SNIPPET_NAME_MAX_LENGTH} characters.`;
    if (draft.displayName.length > SNIPPET_DISPLAY_NAME_MAX_LENGTH) {
        errors.displayName = `Use at most ${SNIPPET_DISPLAY_NAME_MAX_LENGTH} characters.`;
    }
    if (draft.value.length > SNIPPET_VALUE_MAX_LENGTH) errors.value = 'The value is too long.';
    return errors;
}

/**
 * Lists the fields a draft changes compared with the saved record.
 *
 * @param original - The saved record.
 * @param draft - The edited values (the language is ignored: it can't be changed by an update).
 * @returns The changed fields, in display order.
 */
export function diffSnippet(original: ContentSnippet, draft: Omit<SnippetDraft, 'languageId'>): FieldChange[] {
    const changes: FieldChange[] = [];
    const name = draft.name.trim();
    if (name !== original.name) changes.push({ field: 'name', label: 'Name', before: original.name, after: name });
    const displayName = draft.displayName.trim();
    if (displayName !== (original.displayName ?? '')) {
        changes.push({ field: 'displayName', label: 'Display name', before: original.displayName ?? '', after: displayName });
    }
    if (draft.type !== original.type) {
        changes.push({ field: 'type', label: 'Type', before: typeLabel(original.type), after: typeLabel(draft.type) });
    }
    if (draft.value !== original.value) changes.push({ field: 'value', label: 'Value', before: original.value, after: draft.value });
    return changes;
}

/**
 * Formats a snippet type for display.
 *
 * @param type - The type.
 * @returns `Text` or `HTML`.
 */
export function typeLabel(type: SnippetType): string {
    return type === 'html' ? 'HTML' : 'Text';
}

/**
 * Picks the default source version for translating a group: the site's default language version, then the
 * "All languages" version, then any active version.
 *
 * @param group - The snippet group.
 * @param defaultLanguageId - The site's default language id.
 * @returns The source version, or `undefined` when the group has no active version.
 */
export function defaultTranslationSource(group: SnippetGroup, defaultLanguageId: string | null): ContentSnippet | undefined {
    const preferred = defaultLanguageId ? group.byLanguage[defaultLanguageId] : undefined;
    if (preferred?.isActive) return preferred;
    if (group.neutral?.isActive) return group.neutral;
    return Object.values(group.byLanguage).find((version) => version.isActive) ?? group.versions.find((v) => v.isActive);
}

/**
 * Lists the groups, after `currentName` in list order, that have no version in the target language: the queue
 * for "Save and next".
 *
 * @param groups - The groups, in the order the user sees them.
 * @param targetLanguageId - The target site language id.
 * @param currentName - The group being translated, excluded from the queue.
 * @returns The remaining groups; those after the current one come first, then those before it.
 */
export function translationQueue(groups: readonly SnippetGroup[], targetLanguageId: string, currentName: string): SnippetGroup[] {
    const index = groups.findIndex((group) => group.name === currentName);
    const ordered = index >= 0 ? [...groups.slice(index + 1), ...groups.slice(0, index)] : [...groups];
    return ordered.filter((group) => group.hasActive && !group.byLanguage[targetLanguageId]);
}

/**
 * Applies the records-view filters to individual snippet records: search (name, display name, value), type,
 * language and the inactive switch. The missing-translation filters belong to the status view and are ignored.
 *
 * @param snippets - The site's snippet records.
 * @param filters - The filters.
 * @returns The matching records, in the same order.
 */
export function filterRecords(snippets: readonly ContentSnippet[], filters: SnippetFilters): ContentSnippet[] {
    const search = filters.search.trim().toLowerCase();
    return snippets.filter((snippet) => {
        if (!filters.showInactive && !snippet.isActive) return false;
        if (filters.type !== 'all' && snippet.type !== filters.type) return false;
        if (filters.language === NEUTRAL_LANGUAGE_FILTER && snippet.languageId !== null) return false;
        if (filters.language !== 'any' && filters.language !== NEUTRAL_LANGUAGE_FILTER && snippet.languageId !== filters.language) return false;
        if (search && ![snippet.name, snippet.displayName ?? '', snippet.value].some((text) => text.toLowerCase().includes(search))) return false;
        return true;
    });
}

/**
 * Sorts snippet records for the records view. Ties are broken by name, then by language label.
 *
 * @param snippets - The records to sort (not mutated).
 * @param column - The column to sort by.
 * @param direction - The sort direction.
 * @param languages - The site's languages, for the language labels.
 * @returns A new, sorted array.
 */
export function sortRecords(
    snippets: readonly ContentSnippet[],
    column: SnippetRecordSortColumn,
    direction: 'ascending' | 'descending',
    languages: readonly SiteLanguage[],
): ContentSnippet[] {
    const factor = direction === 'ascending' ? 1 : -1;
    const label = (snippet: ContentSnippet) => recordLanguageLabel(languages, snippet.languageId);
    const compare = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: 'base' });
    return [...snippets].sort((a, b) => {
        let result = 0;
        if (column === 'language') result = compare(label(a), label(b));
        else if (column === 'type') result = compare(a.type, b.type);
        else if (column === 'value') result = compare(a.value, b.value);
        else if (column === 'createdOn') result = (a.createdOn ?? '').localeCompare(b.createdOn ?? '');
        if (result === 0) result = compare(a.name, b.name);
        if (result === 0 && column !== 'language') result = compare(label(a), label(b));
        return result * factor;
    });
}

/**
 * The language of a record as the records view shows it: the site language's display name (for example
 * `Chinese - China`), `All languages` for a record with no language, or `Unknown language`.
 *
 * @param languages - The site's languages.
 * @param languageId - The record's language id.
 * @returns The label.
 */
export function recordLanguageLabel(languages: readonly SiteLanguage[], languageId: string | null): string {
    if (languageId === null) return ALL_LANGUAGES_LABEL;
    return languages.find((language) => language.id === languageId)?.displayName ?? 'Unknown language';
}
