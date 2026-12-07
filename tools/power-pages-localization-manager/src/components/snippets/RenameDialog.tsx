import { useEffect, useState } from 'react';
import {
    Button,
    Dialog,
    DialogActions,
    DialogBody,
    DialogContent,
    DialogSurface,
    DialogTitle,
    Field,
    Input,
    MessageBar,
    MessageBarBody,
    Spinner,
    Text,
} from '@fluentui/react-components';
import { languageLabelById, nameExists, SNIPPET_NAME_MAX_LENGTH } from '../../core';
import { useRenameDialogStyles } from '../../styles';
import type { ContentSnippet, Site, SiteLanguage, SnippetGroup, WriteResult } from '../../types';

/** Props for {@link RenameDialog}. */
export interface RenameDialogProps {
    /** The group to rename; `null` closes the dialog. */
    group: SnippetGroup | null;
    site: Site;
    /** All site languages, for labels. */
    languages: readonly SiteLanguage[];
    /** Every snippet record of the site, to block a name that's already used. */
    snippets: readonly ContentSnippet[];
    saving: boolean;
    onRename: (versions: readonly ContentSnippet[], newName: string) => Promise<WriteResult>;
    /** Called after a successful rename with the new name. */
    onRenamed: (newName: string) => void;
    onClose: () => void;
}

/**
 * Renames every language version of a snippet together (FR-51). Warns that templates referencing the old name stop
 * working, and lists every record that will change before confirming.
 */
export function RenameDialog({ group, site, languages, snippets, saving, onRename, onRenamed, onClose }: RenameDialogProps) {
    const styles = useRenameDialogStyles();
    const [name, setName] = useState('');
    const [step, setStep] = useState<'edit' | 'confirm'>('edit');
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        setName(group?.name ?? '');
        setStep('edit');
        setError(null);
    }, [group?.name]);

    const trimmed = name.trim();
    let validation: string | undefined;
    if (!trimmed) validation = 'Enter a name.';
    else if (trimmed.length > SNIPPET_NAME_MAX_LENGTH) validation = `Use at most ${SNIPPET_NAME_MAX_LENGTH} characters.`;
    else if (group && trimmed !== group.name && nameExists(snippets, trimmed)) validation = 'A snippet with this name already exists.';
    const canContinue = !!group && !validation && trimmed !== group.name;

    const rename = async () => {
        if (!group) return;
        const result = await onRename(group.versions, trimmed);
        if (result.ok) {
            onRenamed(trimmed);
            onClose();
        } else {
            setError(result.error);
            setStep('edit');
        }
    };

    return (
        <Dialog open={group !== null} onOpenChange={(_e, data) => !data.open && !saving && onClose()}>
            <DialogSurface>
                <DialogBody>
                    <DialogTitle>{step === 'edit' ? 'Rename content snippet' : 'Confirm rename'}</DialogTitle>
                    <DialogContent className={styles.content}>
                        {error && (
                            <MessageBar intent="error">
                                <MessageBarBody>{error}</MessageBarBody>
                            </MessageBar>
                        )}
                        <MessageBar intent="warning">
                            <MessageBarBody>
                                Templates reference snippets by name. References to '{group?.name}' stop working until they're updated.
                            </MessageBarBody>
                        </MessageBar>
                        {step === 'edit' ? (
                            <Field label="New name" required validationMessage={trimmed !== group?.name ? validation : undefined}>
                                <Input value={name} maxLength={SNIPPET_NAME_MAX_LENGTH} onChange={(_e, data) => setName(data.value)} />
                            </Field>
                        ) : (
                            <>
                                <Text>
                                    Rename '{group?.name}' to <strong>'{trimmed}'</strong> on site <strong>'{site.name}'</strong>. These{' '}
                                    {group?.versions.length} record(s) will be updated:
                                </Text>
                                <ul className={styles.list}>
                                    {group?.versions.map((version) => (
                                        <li key={version.id}>
                                            {languageLabelById(languages, version.languageId)}
                                            {version.isActive ? '' : ' (inactive)'}
                                        </li>
                                    ))}
                                </ul>
                            </>
                        )}
                    </DialogContent>
                    <DialogActions>
                        {step === 'edit' ? (
                            <>
                                <Button appearance="secondary" onClick={onClose}>
                                    Cancel
                                </Button>
                                <Button appearance="primary" disabled={!canContinue} onClick={() => setStep('confirm')}>
                                    Rename…
                                </Button>
                            </>
                        ) : (
                            <>
                                <Button appearance="secondary" disabled={saving} onClick={() => setStep('edit')}>
                                    Back
                                </Button>
                                <Button appearance="primary" disabled={saving} icon={saving ? <Spinner size="tiny" /> : undefined} onClick={() => void rename()}>
                                    Rename {group?.versions.length} record(s)
                                </Button>
                            </>
                        )}
                    </DialogActions>
                </DialogBody>
            </DialogSurface>
        </Dialog>
    );
}
