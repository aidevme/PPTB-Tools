import { useState } from 'react';
import {
    Accordion,
    AccordionHeader,
    AccordionItem,
    AccordionPanel,
    Caption1,
    MessageBar,
    MessageBarBody,
    Subtitle2,
    Text,
} from '@fluentui/react-components';
import { recordLanguageLabel, type ImportCreate, type ImportItem, type ImportUpdate } from '../../../core';
import type { ImportPreview } from '../../../hooks';
import { useImportSnippetsDialogStyles } from '../../../styles';
import type { Site, SiteLanguage, WriteResult } from '../../../types';
import { ChangeList } from '../ChangeList';
import { ProgressOverlay } from '../ProgressOverlay';
import { ConfirmDialog } from './ConfirmDialog';

/** Props for {@link ImportSnippetsDialog}. */
export interface ImportSnippetsDialogProps {
    /** The import to preview; `null` closes the dialog. */
    preview: ImportPreview | null;
    /** The selected site, named in the confirmation. */
    site: Site;
    /** All site languages, for the language labels. */
    languages: readonly SiteLanguage[];
    /** True while the import runs. */
    saving: boolean;
    /** Runs the writes (from `useSnippetActions`). */
    onImport: (items: readonly ImportItem[], onProgress?: (done: number, item: ImportItem) => void) => Promise<WriteResult>;
    onClose: () => void;
}

/**
 * Previews an Excel import before anything is written: names the file and the site, counts the rows, lists the
 * records it creates (name and language), the records it updates (each expandable to its changed fields before and
 * after) and the rows it skips with the reason. Nothing is written until the user confirms; while the writes run, a
 * full-screen {@link ProgressOverlay} names the row being written.
 */
export function ImportSnippetsDialog({ preview, site, languages, saving, onImport, onClose }: ImportSnippetsDialogProps) {
    const styles = useImportSnippetsDialogStyles();
    const [progress, setProgress] = useState<{ done: number; item: ImportItem } | null>(null);
    const plan = preview?.plan;
    const creates = plan?.items.filter((item): item is ImportCreate => item.kind === 'create') ?? [];
    const updates = plan?.items.filter((item): item is ImportUpdate => item.kind === 'update') ?? [];
    const issues = plan?.issues ?? [];
    const total = plan?.items.length ?? 0;
    const language = (languageId: string | null) => recordLanguageLabel(languages, languageId);

    return (
        <>
            <ConfirmDialog
                open={preview !== null && progress === null}
                title="Import content snippets?"
                confirmLabel={total === 0 ? 'Import' : `Import ${total} record${total === 1 ? '' : 's'}`}
                busy={saving}
                confirmDisabled={total === 0}
                onConfirm={async () => {
                    if (!plan) return;
                    setProgress({ done: 0, item: plan.items[0] });
                    try {
                        await onImport(plan.items, (done, item) => setProgress({ done, item }));
                    } finally {
                        setProgress(null);
                        onClose();
                    }
                }}
                onCancel={onClose}
            >
                {preview && plan && (
                    <div className={styles.body}>
                        <Text>
                            <strong>{preview.fileName}</strong> has {plan.rowCount} row{plan.rowCount === 1 ? '' : 's'}. Importing it into site{' '}
                            <strong>&apos;{site.name}&apos;</strong> creates {creates.length} record{creates.length === 1 ? '' : 's'} and updates{' '}
                            {updates.length}; {plan.unchanged} {plan.unchanged === 1 ? 'is' : 'are'} unchanged and {issues.length}{' '}
                            {issues.length === 1 ? 'is' : 'are'} skipped.
                        </Text>
                        {creates.length > 0 && (
                            <div className={styles.section}>
                                <Subtitle2>Create ({creates.length})</Subtitle2>
                                <ul className={styles.list} aria-label="Records to create">
                                    {creates.map((item) => (
                                        <li key={item.row} className={styles.item}>
                                            <span className={styles.name}>{item.draft.name}</span>
                                            <span className={styles.meta}>{language(item.draft.languageId)}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                        {updates.length > 0 && (
                            <div className={styles.section}>
                                <Subtitle2>Update ({updates.length})</Subtitle2>
                                <Caption1>Expand a record to see its values before and after. Only the changed columns are sent.</Caption1>
                                <Accordion className={styles.updates} collapsible multiple aria-label="Records to update">
                                    {updates.map((item) => (
                                        <AccordionItem key={item.row} value={item.row}>
                                            <AccordionHeader size="small">
                                                <span className={styles.updateHeader}>
                                                    <span className={styles.name}>{item.draft.name}</span>
                                                    <span className={styles.meta}>
                                                        {language(item.draft.languageId)} · {item.changes.map((change) => change.label).join(', ')}
                                                    </span>
                                                </span>
                                            </AccordionHeader>
                                            <AccordionPanel className={styles.changes}>
                                                <ChangeList changes={item.changes} />
                                            </AccordionPanel>
                                        </AccordionItem>
                                    ))}
                                </Accordion>
                            </div>
                        )}
                        {issues.length > 0 && (
                            <div className={styles.section}>
                                <Subtitle2>Skipped ({issues.length})</Subtitle2>
                                <ul className={styles.list} aria-label="Skipped rows">
                                    {issues.map((issue) => (
                                        <li key={issue.row} className={styles.issue}>
                                            <span>
                                                <span className={styles.meta}>Row {issue.row}</span>
                                                {issue.name && <span className={styles.name}> {issue.name}</span>}
                                            </span>
                                            <Caption1>{issue.message}</Caption1>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                        {total === 0 ? (
                            <MessageBar intent="info">
                                <MessageBarBody>Nothing to import: no row creates or changes a record.</MessageBarBody>
                            </MessageBar>
                        ) : (
                            <MessageBar intent="warning">
                                <MessageBarBody>
                                    Updates overwrite the values in Dataverse. Records are written one at a time and the import stops at the first
                                    error; a record changed by someone else since the list loaded isn&apos;t overwritten.
                                </MessageBarBody>
                            </MessageBar>
                        )}
                    </div>
                )}
            </ConfirmDialog>
            <ProgressOverlay
                open={progress !== null}
                label={`Importing record ${Math.min((progress?.done ?? 0) + 1, total)} of ${total}`}
                current={progress?.item.draft.name}
                detail={progress ? `${progress.item.kind === 'create' ? 'Creating' : 'Updating'} · ${language(progress.item.draft.languageId)}` : undefined}
                done={progress?.done ?? 0}
                total={total}
            />
        </>
    );
}
