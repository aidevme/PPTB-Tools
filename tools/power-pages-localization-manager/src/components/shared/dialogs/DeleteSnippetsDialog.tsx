import { MessageBar, MessageBarBody, Text } from '@fluentui/react-components';
import { recordLanguageLabel } from '../../../core';
import { useDeleteSnippetsDialogStyles } from '../../../styles';
import type { ContentSnippet, Site, SiteLanguage, WriteResult } from '../../../types';
import { ConfirmDialog } from './ConfirmDialog';

/** Props for {@link DeleteSnippetsDialog}. */
export interface DeleteSnippetsDialogProps {
    /** The records to delete; an empty list closes the dialog. */
    records: readonly ContentSnippet[];
    /** The selected site, named in the confirmation. */
    site: Site;
    /** All site languages, for the language labels. */
    languages: readonly SiteLanguage[];
    /** True while the delete runs. */
    saving: boolean;
    /** Deletes the records (from `useSnippetActions`). */
    onDelete: (records: readonly ContentSnippet[]) => Promise<WriteResult>;
    /** Called after the delete finished, successfully or not, so the caller can clear the checked rows. */
    onDeleted: () => void;
    onClose: () => void;
}

/**
 * Confirms deleting content snippet records: names the site, lists every record by name and language, and warns that
 * templates using a deleted name lose their content and that deleting can't be undone. Nothing is deleted until the
 * user confirms.
 */
export function DeleteSnippetsDialog({ records, site, languages, saving, onDelete, onDeleted, onClose }: DeleteSnippetsDialogProps) {
    const styles = useDeleteSnippetsDialogStyles();
    const count = records.length;
    const names = new Set(records.map((record) => record.name)).size;

    return (
        <ConfirmDialog
            open={count > 0}
            title={count === 1 ? 'Delete content snippet?' : `Delete ${count} content snippet records?`}
            confirmLabel={count === 1 ? 'Delete' : `Delete ${count} records`}
            busy={saving}
            onConfirm={async () => {
                await onDelete(records);
                onDeleted();
                onClose();
            }}
            onCancel={onClose}
        >
            <div className={styles.body}>
                <Text>
                    Permanently delete {count === 1 ? 'this record' : `these ${count} records`}
                    {names > 1 ? ` (${names} snippet names)` : ''} from site <strong>'{site.name}'</strong>?
                </Text>
                <ul className={styles.list} aria-label="Records to delete">
                    {records.map((record) => (
                        <li key={record.id} className={styles.item}>
                            <span className={styles.name}>{record.name}</span>
                            <span className={styles.language}>{recordLanguageLabel(languages, record.languageId)}</span>
                        </li>
                    ))}
                </ul>
                <MessageBar intent="warning">
                    <MessageBarBody>
                        Deleting can&apos;t be undone. Pages and templates that use a deleted snippet name show nothing (or the fallback
                        version) after the site&apos;s cache refreshes.
                    </MessageBarBody>
                </MessageBar>
            </div>
        </ConfirmDialog>
    );
}
