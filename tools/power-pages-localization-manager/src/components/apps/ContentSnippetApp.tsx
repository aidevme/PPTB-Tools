import { useMemo, useRef, useState } from 'react';
import { Text } from '@fluentui/react-components';
import { diffSnippet, findDuplicate, groupSnippets, languageLabelById, nameExists, typeLabel, validateDraft } from '../../core';
import type { SnippetChanges } from '../../services';
import { useContentSnippetAppStyles } from '../../styles';
import type { ContentSnippet, EnvironmentLanguage, Site, SiteLanguage, SnippetDraft, WriteResult } from '../../types';
import { ContentSnippetFormToolbar } from '../layout/toolbars/ContentSnippetFormToolbar';
import { ContentSnippetRecord } from '../records/content-snippet/ContentSnippetRecord';
import { ContentSnippetTranslations } from '../records/content-snippet/ContentSnippetTranslations';
import { ChangeList } from '../shared/ChangeList';
import { ConfirmDialog } from '../shared/dialogs/ConfirmDialog';
import { DeleteSnippetsDialog } from '../shared/dialogs/DeleteSnippetsDialog';
import { TranslateDialog } from '../shared/dialogs/TranslateDialog';

/** What the record page is for: a new snippet, or one existing version. */
export type SnippetFormMode = { kind: 'create' } | { kind: 'edit'; snippet: ContentSnippet };

/** Props for {@link ContentSnippetApp}. */
export interface ContentSnippetAppProps {
    /** The page mode. Give the component a `key` per record (and per Refresh) so the form resets. */
    mode: SnippetFormMode;
    /** The selected site. */
    site: Site;
    /** All site languages, for labels. */
    languages: readonly SiteLanguage[];
    /** The site's active languages, offered for a new snippet. */
    activeLanguages: readonly SiteLanguage[];
    /** The languages enabled in the environment, listed (disabled when not on the site) in the Translate dialog. */
    environmentLanguages?: readonly EnvironmentLanguage[];
    /** Every snippet record of the site, for the duplicate checks (FR-42, FR-43). */
    snippets: readonly ContentSnippet[];
    /** True while a write runs. */
    saving: boolean;
    /** True while the site content reloads. */
    loading: boolean;
    onCreate: (draft: SnippetDraft) => Promise<WriteResult>;
    onUpdate: (original: ContentSnippet, changes: SnippetChanges) => Promise<WriteResult>;
    /** Deletes records (from `useSnippetActions`); used by Delete for this record. */
    onDelete: (records: readonly ContentSnippet[]) => Promise<WriteResult>;
    /**
     * Opens another existing snippet record on the page: offered when the name and language already exist, and by the
     * Translations section (after any discard confirmation).
     */
    onOpenExisting: (snippet: ContentSnippet) => void;
    /**
     * Called after a successful save.
     *
     * @param name - The snippet name.
     * @param id - The record id (the new id after a create, when Dataverse returned one).
     * @param close - True for Save & Close: the caller leaves the page. False for Save: the caller keeps the page
     *   open, showing the saved record.
     */
    onSaved: (name: string, id: string | undefined, close: boolean) => void;
    /** Starts a new snippet on the page (after any discard confirmation). */
    onNew: () => void;
    /** Reloads the site content and resets the form to the stored record (after any discard confirmation). */
    onRefresh: () => void;
    /** Called after this record was deleted; the caller leaves the page. */
    onDeleted: () => void;
    /** Leaves the page without saving (back to the list). */
    onClose: () => void;
}

/** What waits for the "Discard changes?" answer: leaving, a new snippet, a reload, or opening another version. */
type PendingAction = 'back' | 'new' | 'refresh' | { open: ContentSnippet };

function initialDraft(mode: SnippetFormMode, defaultLanguageId: string | null): SnippetDraft {
    if (mode.kind === 'edit') {
        const { snippet } = mode;
        return {
            name: snippet.name,
            displayName: snippet.displayName ?? '',
            type: snippet.type,
            value: snippet.value,
            languageId: snippet.languageId,
        };
    }
    return { name: '', displayName: '', type: 'text', value: '', languageId: defaultLanguageId };
}

/**
 * The content snippet record page, shown instead of the list: the command bar and the form
 * (`ContentSnippetRecord`) for creating a content snippet (FR-40 to FR-45) or updating one version (FR-50 to FR-56).
 * It holds the draft and runs the saves. Saving opens a confirmation that names the site, snippet and
 * language, and for updates shows a before/after diff; leaving with unsaved changes asks first. When editing, the
 * Translations section lists the snippet's other language versions: it opens them here, or opens the Translate dialog
 * for a language without one.
 */
export function ContentSnippetApp(props: ContentSnippetAppProps) {
    const {
        mode,
        site,
        languages,
        activeLanguages,
        environmentLanguages,
        snippets,
        saving,
        loading,
        onCreate,
        onUpdate,
        onDelete,
        onOpenExisting,
        onSaved,
        onNew,
        onRefresh,
        onDeleted,
        onClose,
    } = props;
    const styles = useContentSnippetAppStyles();
    const defaultLanguageId = activeLanguages.some((language) => language.id === site.defaultLanguageId) ? site.defaultLanguageId : null;
    const [draft, setDraft] = useState<SnippetDraft>(() => initialDraft(mode, defaultLanguageId));
    // Which save the confirmation is for: Save stays on the record, Save & Close goes back to the list.
    const [confirming, setConfirming] = useState<'save' | 'saveAndClose' | null>(null);
    const [pending, setPending] = useState<PendingAction | null>(null);
    const [deleting, setDeleting] = useState<readonly ContentSnippet[]>([]);
    // Whether the last delete succeeded: the page is left only then.
    const deleted = useRef(false);
    const [error, setError] = useState<string | null>(null);
    const [touched, setTouched] = useState(false);
    // The language the Translate dialog is open for, or null when it's closed.
    const [translateTo, setTranslateTo] = useState<string | null>(null);

    const isEdit = mode.kind === 'edit';
    const original = mode.kind === 'edit' ? mode.snippet : null;
    const errors = validateDraft(draft);
    const duplicate = !isEdit && draft.name.trim() ? findDuplicate(snippets, draft.name, draft.languageId) : undefined;
    const existsElsewhere = !isEdit && !duplicate && draft.name.trim() !== '' && nameExists(snippets, draft.name);
    const changes = useMemo(() => (original ? diffSnippet(original, draft) : []), [original, draft]);
    const dirty = JSON.stringify(initialDraft(mode, defaultLanguageId)) !== JSON.stringify(draft);
    const canContinue = Object.keys(errors).length === 0 && !duplicate && (!isEdit || changes.length > 0);
    const languageText = languageLabelById(languages, draft.languageId);
    // Every version of the open snippet's name (edit mode), for the Translations section and the Translate dialog.
    const group = useMemo(() => {
        if (!original) return null;
        return (
            groupSnippets(
                snippets.filter((snippet) => snippet.name === original.name),
                site.defaultLanguageId,
            )[0] ?? null
        );
    }, [original, snippets, site.defaultLanguageId]);

    const run = (action: PendingAction) => {
        if (typeof action === 'object') onOpenExisting(action.open);
        else if (action === 'back') onClose();
        else if (action === 'new') onNew();
        else onRefresh();
    };
    // Back, New and Refresh would lose unsaved changes, so they ask first.
    const request = (action: PendingAction) => {
        if (saving) return;
        if (dirty) setPending(action);
        else run(action);
    };
    const requestSave = (kind: 'save' | 'saveAndClose') => {
        setTouched(true);
        if (canContinue) setConfirming(kind);
    };

    const save = async () => {
        const close = confirming === 'saveAndClose';
        setError(null);
        let result: WriteResult;
        if (original) {
            const update: SnippetChanges = {};
            for (const change of changes) {
                if (change.field === 'displayName') update.displayName = draft.displayName;
                else if (change.field === 'type') update.type = draft.type;
                else if (change.field === 'value') update.value = draft.value;
            }
            result = await onUpdate(original, update);
        } else {
            result = await onCreate(draft);
        }
        setConfirming(null);
        if (result.ok) {
            onSaved(draft.name.trim(), result.id ?? original?.id, close);
        } else {
            // Keep the user's input (section 8) and stay on the form.
            setError(result.error);
        }
    };

    const update = (patch: Partial<SnippetDraft>) => {
        setTouched(true);
        setDraft((current) => ({ ...current, ...patch }));
    };

    return (
        <div className={styles.page}>
            <ContentSnippetFormToolbar
                canSave={canContinue}
                canDelete={original !== null}
                busy={saving || loading}
                onBack={() => request('back')}
                onSave={() => requestSave('save')}
                onSaveAndClose={() => requestSave('saveAndClose')}
                onNew={() => request('new')}
                onDelete={() => original && setDeleting([original])}
                onRefresh={() => request('refresh')}
            />
            <ContentSnippetRecord
                draft={draft}
                isEdit={isEdit}
                errors={errors}
                touched={touched}
                languageText={languageText}
                site={site}
                activeLanguages={activeLanguages}
                duplicate={duplicate}
                existsElsewhere={existsElsewhere}
                error={error}
                onChange={update}
                onOpenExisting={onOpenExisting}
            />
            {original && group && (
                <ContentSnippetTranslations
                    group={group}
                    currentId={original.id}
                    activeLanguages={activeLanguages}
                    busy={saving || loading}
                    onOpen={(snippet) => request({ open: snippet })}
                    onTranslate={setTranslateTo}
                />
            )}
            <TranslateDialog
                group={translateTo ? group : null}
                initialTargetId={translateTo}
                site={site}
                languages={languages}
                activeLanguages={activeLanguages}
                environmentLanguages={environmentLanguages}
                saving={saving}
                onCreate={onCreate}
                onUpdate={onUpdate}
                onClose={() => setTranslateTo(null)}
            />
            <ConfirmDialog
                open={confirming !== null}
                title={isEdit ? 'Confirm update' : 'Confirm new content snippet'}
                confirmLabel={isEdit ? 'Update' : 'Create'}
                cancelLabel="Back"
                busy={saving}
                onConfirm={() => void save()}
                onCancel={() => setConfirming(null)}
            >
                <div className={styles.summary}>
                    {isEdit ? (
                        <>
                            <Text>
                                Update content snippet <strong>'{draft.name}'</strong> ({languageText}) on site <strong>'{site.name}'</strong>?
                            </Text>
                            <ChangeList changes={changes} />
                        </>
                    ) : (
                        <Text>
                            Create content snippet <strong>'{draft.name.trim()}'</strong> ({languageText}, {typeLabel(draft.type)}) on site{' '}
                            <strong>'{site.name}'</strong>?
                        </Text>
                    )}
                </div>
            </ConfirmDialog>
            <ConfirmDialog
                open={pending !== null}
                title="Discard changes?"
                confirmLabel="Discard"
                cancelLabel="Keep editing"
                onConfirm={() => {
                    const action = pending;
                    setPending(null);
                    if (action) run(action);
                }}
                onCancel={() => setPending(null)}
            >
                Your changes to this snippet haven&apos;t been saved.
            </ConfirmDialog>
            <DeleteSnippetsDialog
                records={deleting}
                site={site}
                languages={languages}
                saving={saving}
                onDelete={async (records) => {
                    const result = await onDelete(records);
                    deleted.current = result.ok;
                    return result;
                }}
                onDeleted={() => {
                    if (deleted.current) onDeleted();
                }}
                onClose={() => setDeleting([])}
            />
        </div>
    );
}
