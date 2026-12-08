import { useCallback, useState } from 'react';
import { toFriendlyMessage } from '../core/errors';
import type { ImportItem } from '../core/snippetImport';
import { createSnippet, deleteSnippet, notify, updateSnippet, type SnippetChanges } from '../services';
import type { ContentSnippet, Site, SnippetDraft, WriteResult } from '../types';

/** What {@link useSnippetActions} returns. */
export interface SnippetActions {
    /** True while a write is running. */
    saving: boolean;
    /** Creates a snippet on the selected site (FR-40 to FR-45, FR-62). */
    create: (draft: SnippetDraft) => Promise<WriteResult>;
    /** Updates a snippet with only the changed columns, after the conflict check (FR-50 to FR-56, FR-63). */
    update: (original: ContentSnippet, changes: SnippetChanges) => Promise<WriteResult>;
    /** Renames every given version, stopping at the first failure (FR-51). */
    rename: (versions: readonly ContentSnippet[], newName: string) => Promise<WriteResult>;
    /** Deletes every given record, one at a time, stopping at the first failure. Deletion is permanent. */
    remove: (records: readonly ContentSnippet[]) => Promise<WriteResult>;
    /**
     * Runs the writes of an import, one at a time in row order, stopping at the first failure. Updates send only the
     * changed columns, after the conflict check. Reloads the site content once, at the end.
     *
     * @param items - The creates and updates from `planImport`.
     * @param onProgress - Called before each write with the number of writes done and the item being written.
     */
    importSnippets: (items: readonly ImportItem[], onProgress?: (done: number, item: ImportItem) => void) => Promise<WriteResult>;
}

/**
 * Write operations on content snippets. Each one reports success or failure through a PPTB notification and
 * reloads the site content afterwards; the caller confirms with the user before calling them.
 *
 * @param site - The selected site.
 * @param reload - Reloads the site content after a write.
 * @returns The actions and the saving flag.
 */
export function useSnippetActions(site: Site | null, reload: () => Promise<void>): SnippetActions {
    const [saving, setSaving] = useState(false);

    const run = useCallback(
        async (successTitle: string, successBody: string, failureTitle: string, work: () => Promise<string | undefined>): Promise<WriteResult> => {
            setSaving(true);
            try {
                const id = await work();
                notify('success', successTitle, successBody);
                await reload();
                return { ok: true, id };
            } catch (caught) {
                console.error(`${failureTitle}:`, caught);
                const message = toFriendlyMessage(caught, 'write');
                notify('error', failureTitle, message);
                // Reload so a deleted or changed record shows its current state.
                await reload();
                return { ok: false, error: message };
            } finally {
                setSaving(false);
            }
        },
        [reload],
    );

    const create = useCallback(
        (draft: SnippetDraft) => {
            if (!site) return Promise.resolve<WriteResult>({ ok: false, error: 'Select a site first.' });
            return run('Content snippet created', `'${draft.name.trim()}' was created on ${site.name}.`, "Couldn't create the content snippet", () =>
                createSnippet(site.id, draft),
            );
        },
        [run, site],
    );

    const update = useCallback(
        (original: ContentSnippet, changes: SnippetChanges) =>
            run('Content snippet updated', `'${original.name}' was updated.`, "Couldn't update the content snippet", async () => {
                await updateSnippet(original, changes);
                return original.id;
            }),
        [run],
    );

    const rename = useCallback(
        (versions: readonly ContentSnippet[], newName: string) => {
            let renamed = 0;
            return run(
                'Content snippet renamed',
                `${versions.length} record(s) renamed to '${newName.trim()}'.`,
                "Couldn't rename every record",
                async () => {
                    try {
                        for (const version of versions) {
                            await updateSnippet(version, { name: newName });
                            renamed += 1;
                        }
                    } catch (caught) {
                        if (renamed > 0) {
                            notify('warning', 'Rename stopped', `${renamed} of ${versions.length} record(s) were renamed before the error.`);
                        }
                        throw caught;
                    }
                    return undefined;
                },
            );
        },
        [run],
    );

    const remove = useCallback(
        (records: readonly ContentSnippet[]) => {
            let deleted = 0;
            return run(
                'Content snippets deleted',
                `${records.length} record(s) were deleted${site ? ` from ${site.name}` : ''}.`,
                "Couldn't delete every record",
                async () => {
                    try {
                        for (const record of records) {
                            await deleteSnippet(record.id);
                            deleted += 1;
                        }
                    } catch (caught) {
                        if (deleted > 0) {
                            notify('warning', 'Delete stopped', `${deleted} of ${records.length} record(s) were deleted before the error.`);
                        }
                        throw caught;
                    }
                    return undefined;
                },
            );
        },
        [run, site],
    );

    const importSnippets = useCallback(
        (items: readonly ImportItem[], onProgress?: (done: number, item: ImportItem) => void) => {
            if (!site) return Promise.resolve<WriteResult>({ ok: false, error: 'Select a site first.' });
            const creates = items.filter((item) => item.kind === 'create').length;
            const updates = items.length - creates;
            let written = 0;
            return run(
                'Content snippets imported',
                `${creates} record(s) created and ${updates} updated on ${site.name}.`,
                "Couldn't import every row",
                async () => {
                    try {
                        for (const item of items) {
                            onProgress?.(written, item);
                            if (item.kind === 'create') await createSnippet(site.id, item.draft);
                            else {
                                const changed = new Set(item.changes.map((change) => change.field));
                                const changes: SnippetChanges = {
                                    displayName: changed.has('displayName') ? item.draft.displayName : undefined,
                                    type: changed.has('type') ? item.draft.type : undefined,
                                    value: changed.has('value') ? item.draft.value : undefined,
                                };
                                await updateSnippet(item.original, changes);
                            }
                            written += 1;
                        }
                    } catch (caught) {
                        if (written > 0) {
                            notify('warning', 'Import stopped', `${written} of ${items.length} row(s) were written before the error.`);
                        }
                        throw caught;
                    }
                    return undefined;
                },
            );
        },
        [run, site],
    );

    return { saving, create, update, rename, remove, importSnippets };
}
