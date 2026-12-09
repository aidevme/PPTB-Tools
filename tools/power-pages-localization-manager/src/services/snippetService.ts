import { ConflictError } from '../core/errors';
import { isGuid } from '../core/odata';
import { mapSnippetRow, SNIPPET_COLUMNS, SNIPPET_TYPE_CODES } from '../core/snippets';
import type { ContentSnippet, SnippetDraft, SnippetType } from '../types';
import { queryAll } from './dataverse';

const ENTITY = 'mspp_contentsnippet';

/**
 * Loads every content snippet of a site, active and inactive.
 *
 * @param siteId - The `mspp_websiteid`.
 * @returns The snippet records.
 */
export async function loadSnippets(siteId: string): Promise<ContentSnippet[]> {
    if (!isGuid(siteId)) throw new Error(`Invalid site id: ${siteId}`);
    const rows = await queryAll(`mspp_contentsnippets?$select=${SNIPPET_COLUMNS.join(',')}&$filter=_mspp_websiteid_value eq ${siteId}`);
    return rows.map(mapSnippetRow).filter((snippet) => snippet.id);
}

/**
 * Creates a content snippet on a site.
 *
 * @param siteId - The `mspp_websiteid` the snippet belongs to.
 * @param draft - The values; `languageId` `null` creates an "All languages" snippet.
 * @returns The new record id.
 */
export async function createSnippet(siteId: string, draft: SnippetDraft): Promise<string> {
    const record: Record<string, unknown> = {
        mspp_name: draft.name.trim(),
        mspp_type: SNIPPET_TYPE_CODES[draft.type],
        mspp_value: draft.value,
        'mspp_websiteid@odata.bind': `/mspp_websites(${siteId})`,
    };
    const displayName = draft.displayName.trim();
    if (displayName) record.mspp_display_name = displayName;
    if (draft.languageId) record['mspp_contentsnippetlanguageid@odata.bind'] = `/mspp_websitelanguages(${draft.languageId})`;
    const result = await window.dataverseAPI.create(ENTITY, record);
    return result.id;
}

/** The columns an update can change. */
export interface SnippetChanges {
    name?: string;
    displayName?: string;
    type?: SnippetType;
    value?: string;
}

/**
 * Updates a content snippet after checking it hasn't changed since it was loaded.
 *
 * @param original - The record as loaded; its `modifiedOn` is compared with the current one.
 * @param changes - Only the changed columns.
 * @throws {@link ConflictError} when the record was modified in the meantime.
 */
export async function updateSnippet(original: ContentSnippet, changes: SnippetChanges): Promise<void> {
    const current = await window.dataverseAPI.retrieve(ENTITY, original.id, ['mspp_modifiedon']);
    const currentModifiedOn = typeof current.mspp_modifiedon === 'string' ? current.mspp_modifiedon : null;
    if (original.modifiedOn && currentModifiedOn && currentModifiedOn !== original.modifiedOn) throw new ConflictError();

    const record: Record<string, unknown> = {};
    if (changes.name !== undefined) record.mspp_name = changes.name.trim();
    if (changes.displayName !== undefined) record.mspp_display_name = changes.displayName.trim() || null;
    if (changes.type !== undefined) record.mspp_type = SNIPPET_TYPE_CODES[changes.type];
    if (changes.value !== undefined) record.mspp_value = changes.value;
    if (Object.keys(record).length === 0) return;
    await window.dataverseAPI.update(ENTITY, original.id, record);
}

/**
 * Deletes a content snippet record. Deletion is permanent; the caller confirms with the user first.
 *
 * @param id - The record's `mspp_contentsnippetid`.
 */
export async function deleteSnippet(id: string): Promise<void> {
    await window.dataverseAPI.delete(ENTITY, id);
}
