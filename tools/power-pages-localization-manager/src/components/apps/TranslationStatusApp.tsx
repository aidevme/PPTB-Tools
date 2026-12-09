import { useState } from 'react';
import { missingLanguages } from '../../core';
import type { SnippetChanges } from '../../services';
import { useContentSnippetAppStyles } from '../../styles';
import type { ContentSnippet, EnvironmentLanguage, Site, SiteLanguage, SnippetDraft, SnippetGroup, WriteResult } from '../../types';
import { TranslationStatusRecordToolbar } from '../layout/toolbars/TranslationStatusRecordToolbar';
import { TranslationStatusRecord } from '../records/translation-status/TranslationStatusRecord';
import { TranslateDialog } from '../shared/dialogs/TranslateDialog';
import { RenameDialog } from '../snippets/RenameDialog';

/** Props for {@link TranslationStatusApp}. */
export interface TranslationStatusAppProps {
    /** Every version of the snippet's name, from `groupSnippets`. */
    group: SnippetGroup;
    /** The selected site. */
    site: Site;
    /** All site languages, for labels. */
    languages: readonly SiteLanguage[];
    /** The site's active languages: one Translations row each, and the Translate targets. */
    activeLanguages: readonly SiteLanguage[];
    /** The languages enabled in the environment, listed (disabled when not on the site) in the Translate dialog. */
    environmentLanguages?: readonly EnvironmentLanguage[];
    /** Every snippet record of the site, for the Rename dialog's duplicate check. */
    snippets: readonly ContentSnippet[];
    /** True while a write runs. */
    saving: boolean;
    /** True while the site content reloads. */
    loading: boolean;
    onCreate: (draft: SnippetDraft) => Promise<WriteResult>;
    onUpdate: (original: ContentSnippet, changes: SnippetChanges) => Promise<WriteResult>;
    /** Renames every given version (from `useSnippetActions`). */
    onRename: (versions: readonly ContentSnippet[], newName: string) => Promise<WriteResult>;
    /**
     * Called after a rename, so the caller shows the page for the new name.
     *
     * @param newName - The snippet's new name.
     */
    onRenamed: (newName: string) => void;
    /** Opens one language version on the content snippet record page. */
    onOpenVersion: (snippet: ContentSnippet) => void;
    /** Reloads the site content. */
    onRefresh: () => void;
    /** Back to the Translation status list. */
    onClose: () => void;
}

/**
 * The translation status record page, shown instead of the list when a row of the Translation status view is opened,
 * like the content snippet record page (`ContentSnippetApp`): the command bar (Back, Translate, Rename, Refresh) and
 * the record (`TranslationStatusRecord`) with the snippet and its translation status in every site language. It opens
 * the Translate dialog (from the command bar, preselecting the first missing language, or from a Translations row) and
 * the Rename dialog, which confirm their writes; a language version opens on the content snippet record page.
 */
export function TranslationStatusApp(props: TranslationStatusAppProps) {
    const {
        group,
        site,
        languages,
        activeLanguages,
        environmentLanguages,
        snippets,
        saving,
        loading,
        onCreate,
        onUpdate,
        onRename,
        onRenamed,
        onOpenVersion,
        onRefresh,
        onClose,
    } = props;
    const styles = useContentSnippetAppStyles();
    // The Translate dialog: closed (null) or open with the language to preselect (null for the dialog's default).
    const [translate, setTranslate] = useState<{ targetId: string | null } | null>(null);
    const [renaming, setRenaming] = useState(false);
    const busy = saving || loading;
    // Like the details panel: translating needs an active version to translate from.
    const canTranslate = group.hasActive;

    return (
        <div className={styles.page}>
            <TranslationStatusRecordToolbar
                canTranslate={canTranslate}
                busy={busy}
                onBack={onClose}
                onTranslate={() => setTranslate({ targetId: missingLanguages(group, activeLanguages)[0]?.id ?? null })}
                onRename={() => setRenaming(true)}
                onRefresh={onRefresh}
            />
            <TranslationStatusRecord
                group={group}
                site={site}
                activeLanguages={activeLanguages}
                busy={busy}
                onOpen={onOpenVersion}
                onTranslate={(languageId) => setTranslate({ targetId: languageId })}
            />
            <TranslateDialog
                group={translate ? group : null}
                initialTargetId={translate?.targetId ?? null}
                site={site}
                languages={languages}
                activeLanguages={activeLanguages}
                environmentLanguages={environmentLanguages}
                saving={saving}
                onCreate={onCreate}
                onUpdate={onUpdate}
                onClose={() => setTranslate(null)}
            />
            <RenameDialog
                group={renaming ? group : null}
                site={site}
                languages={languages}
                snippets={snippets}
                saving={saving}
                onRename={onRename}
                onRenamed={onRenamed}
                onClose={() => setRenaming(false)}
            />
        </div>
    );
}
