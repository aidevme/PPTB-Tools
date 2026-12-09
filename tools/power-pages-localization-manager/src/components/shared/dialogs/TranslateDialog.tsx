import { useEffect, useMemo, useState } from 'react';
import {
    Badge,
    Button,
    Caption1,
    Card,
    CardHeader,
    Dialog,
    DialogActions,
    DialogBody,
    DialogContent,
    DialogSurface,
    DialogTitle,
    Dropdown,
    Field,
    Menu,
    MenuItemRadio,
    MenuList,
    MenuPopover,
    MenuTrigger,
    type MenuButtonProps,
    MessageBar,
    MessageBarBody,
    Option,
    Spinner,
    SplitButton,
    Subtitle2,
    Text,
} from '@fluentui/react-components';
import { DismissRegular, DocumentTextRegular, TranslateRegular } from '@fluentui/react-icons';
import { defaultTranslationSource, environmentLanguageLabel, languageLabelById, siteLanguageLabel, typeLabel } from '../../../core';
import { translateSnippetValue, type SnippetChanges } from '../../../services';
import { useTranslateDialogStyles } from '../../../styles';
import type { ContentSnippet, EnvironmentLanguage, Site, SiteLanguage, SnippetDraft, SnippetGroup, WriteResult } from '../../../types';
import { ChangeList } from '../ChangeList';
import { ConfirmDialog } from './ConfirmDialog';
import { ValueEditor } from '../ValueEditor';

/** Props for {@link TranslateDialog}. */
export interface TranslateDialogProps {
    /** The group to translate; `null` closes the dialog. */
    group: SnippetGroup | null;
    /** The target language to preselect, if any. */
    initialTargetId: string | null;
    site: Site;
    /** All site languages, for labels. */
    languages: readonly SiteLanguage[];
    /** The site's active languages: the possible targets. */
    activeLanguages: readonly SiteLanguage[];
    /**
     * The languages enabled in the environment. Those the site doesn't have are listed in the Target dropdown too,
     * disabled: a snippet's language must be one of the site's, so they have to be added to the site first.
     */
    environmentLanguages?: readonly EnvironmentLanguage[];
    saving: boolean;
    onCreate: (draft: SnippetDraft) => Promise<WriteResult>;
    onUpdate: (original: ContentSnippet, changes: SnippetChanges) => Promise<WriteResult>;
    /**
     * Called after a successful save (Save or Save all), before the dialog closes; the snippets have already been
     * reloaded by then. Not called when nothing was written.
     */
    onSaved?: () => void;
    onClose: () => void;
}

/**
 * Translation of a snippet into another site language (FR-60 to FR-67), in a non-modal Fluent UI dialog: two cards, Source (its
 * language picker and value) and Target below it (its language picker, which also lists the environment languages the
 * site doesn't have, disabled, and the translation). The footer's split button picks the mode (default Translate) and
 * machine-translates the source with Azure Translator into the target box: Translate into the one target language,
 * Translate All into a box for every site language the snippet is missing. The user reviews the text, and Save (after a
 * confirmation) creates or updates the target version, or creates all the missing ones.
 */
export function TranslateDialog(props: TranslateDialogProps) {
    const {
        group,
        initialTargetId,
        site,
        languages,
        activeLanguages,
        environmentLanguages = [],
        saving,
        onCreate,
        onUpdate,
        onSaved,
        onClose,
    } = props;
    const styles = useTranslateDialogStyles();

    const sources = useMemo(() => (group ? group.versions.filter((version) => version.isActive) : []), [group]);
    const [sourceId, setSourceId] = useState<string | null>(null);
    const [targetId, setTargetId] = useState<string | null>(null);
    const [value, setValue] = useState('');
    const [initialValue, setInitialValue] = useState('');
    const [confirm, setConfirm] = useState(false);
    const [confirmDiscard, setConfirmDiscard] = useState<null | (() => void)>(null);
    const [error, setError] = useState<string | null>(null);
    // Translate: one target language. Translate All: every site language the snippet is missing, at once.
    const [mode, setMode] = useState<'one' | 'all'>('one');
    // Translate All: the translations typed so far, by language id; a language not in here still has the source text.
    const [allValues, setAllValues] = useState<Record<string, string>>({});
    // A machine translation is running, and whether the target text came from one (until the user saves or switches).
    const [translating, setTranslating] = useState(false);
    const [machineTranslated, setMachineTranslated] = useState(false);

    // Pick the source and target when the dialog opens on a group.
    useEffect(() => {
        if (!group) return;
        const source = defaultTranslationSource(group, site.defaultLanguageId);
        setSourceId(source?.id ?? null);
        const firstTarget =
            initialTargetId ??
            activeLanguages.find((language) => language.id !== source?.languageId && !group.byLanguage[language.id])?.id ??
            activeLanguages.find((language) => language.id !== source?.languageId)?.id ??
            null;
        setTargetId(firstTarget);
        setError(null);
        setMode('one');
        setMachineTranslated(false);
        // Only when a different group or target is requested; reloads of the same group keep the user's text.
    }, [group?.name, initialTargetId]);

    const source = sources.find((version) => version.id === sourceId) ?? null;
    const existingTarget = group && targetId ? (group.byLanguage[targetId] ?? null) : null;
    const existingTargetId = existingTarget?.id ?? null;

    // Prefill the target: the existing translation, or the source text for a new one (FR-62, FR-63).
    useEffect(() => {
        const prefill = existingTarget ? existingTarget.value : (source?.value ?? '');
        setValue(prefill);
        setInitialValue(prefill);
        setMachineTranslated(false);
    }, [group?.name, targetId, existingTargetId, sourceId]);

    // Translate All starts again from the source text when the group or the source changes.
    useEffect(() => setAllValues({}), [group?.name, sourceId]);

    const targets = activeLanguages.filter((language) => language.id !== source?.languageId);
    // The site languages the snippet has no version in yet: the Translate All targets.
    const missing = group ? targets.filter((language) => !group.byLanguage[language.id]) : [];
    const allValueOf = (languageId: string) => allValues[languageId] ?? source?.value ?? '';
    const allSameAsSource = missing.filter((language) => source !== null && allValueOf(language.id) === source.value);
    // Environment languages the site doesn't have (matched by LCID): listed, but not selectable.
    const siteLcids = new Set(activeLanguages.map((language) => language.lcid));
    const notOnSite = environmentLanguages.filter((language) => !siteLcids.has(language.lcid));
    const dirty = mode === 'one' ? value !== initialValue : Object.keys(allValues).some((id) => allValues[id] !== (source?.value ?? ''));
    const isNew = !existingTarget;
    const unchanged = !isNew && value === existingTarget.value;
    const sameAsSource = isNew && source !== null && value === source.value;
    const targetLanguage = activeLanguages.find((language) => language.id === targetId);
    const type = source?.type ?? group?.type ?? 'text';

    const guard = (action: () => void) => {
        if (saving) return;
        if (dirty) setConfirmDiscard(() => action);
        else action();
    };

    const save = async () => {
        if (!group || !targetId || !source) return;
        setError(null);
        const result = existingTarget
            ? await onUpdate(existingTarget, { value })
            : await onCreate({ name: group.name, displayName: source.displayName ?? '', type: source.type, value, languageId: targetId });
        setConfirm(false);
        if (!result.ok) {
            setError(result.error);
            return;
        }
        setInitialValue(value);
        onSaved?.();
        onClose();
    };

    // Translate All: creates the missing versions one by one; stops at the first failure (the created ones stay, and
    // drop out of the list when the snippets reload).
    const saveAll = async () => {
        if (!group || !source) return;
        setError(null);
        for (const language of missing) {
            const result = await onCreate({
                name: group.name,
                displayName: source.displayName ?? '',
                type: source.type,
                value: allValueOf(language.id),
                languageId: language.id,
            });
            if (!result.ok) {
                setConfirm(false);
                setError(`${siteLanguageLabel(language)}: ${result.error}`);
                return;
            }
        }
        setConfirm(false);
        setAllValues({});
        onSaved?.();
        onClose();
    };

    // Translate / Translate All: fills the target box(es) with Azure Translator's translation of the source, for the
    // user to review; nothing is saved until Save is confirmed.
    const machineTranslate = async () => {
        if (!source) return;
        const languagesToFill = mode === 'all' ? missing : targetLanguage ? [targetLanguage] : [];
        if (languagesToFill.length === 0) return;
        const from = languages.find((language) => language.id === source.languageId)?.code ?? null;
        setError(null);
        setTranslating(true);
        try {
            const result = await translateSnippetValue(
                source.value,
                type === 'html',
                from,
                languagesToFill.map((language) => language.code),
            );
            if (mode === 'all') {
                setAllValues(Object.fromEntries(languagesToFill.map((language) => [language.id, result[language.code] ?? ''])));
            } else {
                setValue(result[languagesToFill[0].code] ?? '');
            }
            setMachineTranslated(true);
        } catch (e) {
            setError(e instanceof Error ? e.message : String(e));
        } finally {
            setTranslating(false);
        }
    };
    const canTranslate = Boolean(source) && (mode === 'all' ? missing.length > 0 : Boolean(targetLanguage));

    const startSave = () => {
        // Nothing to write: just close.
        if (mode === 'one' && unchanged) onClose();
        else setConfirm(true);
    };
    const canSave = mode === 'one' ? Boolean(source && targetId) : Boolean(source) && missing.length > 0;

    return (
        <>
            <Dialog modalType="non-modal" open={group !== null} onOpenChange={(_e, data) => !data.open && guard(onClose)}>
                <DialogSurface className={styles.surface}>
                    {group && (
                        <DialogBody className={styles.dialogBody}>
                            <DialogTitle
                                action={<Button appearance="subtle" aria-label="Close" icon={<DismissRegular />} onClick={() => guard(onClose)} />}
                            >
                                <span className={styles.title}>
                                    Translate: {group.name} ({typeLabel(type)})
                                </span>
                            </DialogTitle>
                            <DialogContent className={styles.content}>
                                {error && (
                                    <MessageBar intent="error">
                                        <MessageBarBody>{error}</MessageBarBody>
                                    </MessageBar>
                                )}
                                {machineTranslated && (
                                    <MessageBar intent="info">
                                        <MessageBarBody>Machine translated by Azure Translator: review the translation before saving.</MessageBarBody>
                                    </MessageBar>
                                )}
                                {!source ? (
                                    <MessageBar intent="warning">
                                        <MessageBarBody>This snippet has no active version to translate from.</MessageBarBody>
                                    </MessageBar>
                                ) : (
                                    <>
                                        <div className={styles.panes}>
                                            <Card className={styles.card} appearance="outline" role="region" aria-label="Source">
                                                <CardHeader
                                                    image={
                                                        <span className={styles.cardIcon} aria-hidden="true">
                                                            <DocumentTextRegular />
                                                        </span>
                                                    }
                                                    header={<Subtitle2 as="h3">Source</Subtitle2>}
                                                    description={<Caption1 className={styles.hint}>The version to translate from.</Caption1>}
                                                />
                                                <Field label="Language">
                                                    <Dropdown
                                                        value={languageLabelById(languages, source.languageId)}
                                                        selectedOptions={[source.id]}
                                                        onOptionSelect={(_e, data) => {
                                                            const id = data.optionValue ?? null;
                                                            guard(() => setSourceId(id));
                                                        }}
                                                    >
                                                        {sources.map((version) => (
                                                            <Option
                                                                key={version.id}
                                                                value={version.id}
                                                                text={languageLabelById(languages, version.languageId)}
                                                            >
                                                                {languageLabelById(languages, version.languageId)}
                                                            </Option>
                                                        ))}
                                                    </Dropdown>
                                                </Field>
                                                <ValueEditor label="Value (read-only)" type={type} value={source.value} />
                                            </Card>
                                            <Card className={styles.card} appearance="outline" role="region" aria-label="Target">
                                                <CardHeader
                                                    image={
                                                        <span className={styles.cardIcon} aria-hidden="true">
                                                            <TranslateRegular />
                                                        </span>
                                                    }
                                                    header={
                                                        <div className={styles.cardTitle}>
                                                            <Subtitle2 as="h3">{mode === 'all' ? 'Targets' : 'Target'}</Subtitle2>
                                                            {mode === 'all' ? (
                                                                <Badge appearance="tint" color="brand">
                                                                    {missing.length} missing
                                                                </Badge>
                                                            ) : (
                                                                targets.length > 0 &&
                                                                targetLanguage && (
                                                                    <Badge appearance="tint" color={isNew ? 'brand' : 'informative'}>
                                                                        {isNew ? 'New' : 'Existing'}
                                                                    </Badge>
                                                                )
                                                            )}
                                                        </div>
                                                    }
                                                    description={
                                                        <Caption1 className={styles.hint}>
                                                            {mode === 'all'
                                                                ? 'Every site language the snippet has no version in yet, each with its translation.'
                                                                : 'The language to translate into, and the translation.'}
                                                        </Caption1>
                                                    }
                                                />
                                                {targets.length === 0 ? (
                                                    <MessageBar intent="info">
                                                        <MessageBarBody>The site has no other active language to translate into.</MessageBarBody>
                                                    </MessageBar>
                                                ) : mode === 'all' ? (
                                                    missing.length === 0 ? (
                                                        <MessageBar intent="success">
                                                            <MessageBarBody>The snippet has a version in every site language.</MessageBarBody>
                                                        </MessageBar>
                                                    ) : (
                                                        missing.map((language) => (
                                                            <ValueEditor
                                                                key={language.id}
                                                                label={siteLanguageLabel(language)}
                                                                type={type}
                                                                value={allValueOf(language.id)}
                                                                onChange={(next) => setAllValues((current) => ({ ...current, [language.id]: next }))}
                                                            />
                                                        ))
                                                    )
                                                ) : (
                                                    <>
                                                        <Field
                                                            label="Language"
                                                            hint={
                                                                notOnSite.length > 0
                                                                    ? 'Every language enabled in the environment is listed. Those not on the site are greyed out: add them to the site first (Power Pages Management app, Supported Languages).'
                                                                    : undefined
                                                            }
                                                        >
                                                            <Dropdown
                                                                value={targetLanguage ? siteLanguageLabel(targetLanguage) : ''}
                                                                placeholder="Select a language"
                                                                selectedOptions={targetId ? [targetId] : []}
                                                                onOptionSelect={(_e, data) => {
                                                                    const id = data.optionValue ?? null;
                                                                    guard(() => setTargetId(id));
                                                                }}
                                                            >
                                                                {targets.map((language) => (
                                                                    <Option key={language.id} value={language.id} text={siteLanguageLabel(language)}>
                                                                        {siteLanguageLabel(language)}
                                                                        {group.byLanguage[language.id] ? '' : ' (new)'}
                                                                    </Option>
                                                                ))}
                                                                {notOnSite.map((language) => (
                                                                    <Option
                                                                        key={`environment-${language.lcid}`}
                                                                        value={`environment-${language.lcid}`}
                                                                        text={environmentLanguageLabel(language)}
                                                                        disabled
                                                                    >
                                                                        {environmentLanguageLabel(language)} (not on the site)
                                                                    </Option>
                                                                ))}
                                                            </Dropdown>
                                                        </Field>
                                                        <ValueEditor label="Translation" type={type} value={value} onChange={setValue} />
                                                    </>
                                                )}
                                            </Card>
                                        </div>
                                    </>
                                )}
                            </DialogContent>
                            <DialogActions>
                                <Button appearance="secondary" disabled={saving} onClick={() => guard(onClose)}>
                                    Cancel
                                </Button>
                                <Menu
                                    positioning="above-end"
                                    checkedValues={{ mode: [mode] }}
                                    onCheckedValueChange={(_e, data) => {
                                        const next = data.checkedItems[0] === 'all' ? 'all' : 'one';
                                        if (next !== mode)
                                            guard(() => {
                                                setMode(next);
                                                setMachineTranslated(false);
                                            });
                                    }}
                                >
                                    <MenuTrigger disableButtonEnhancement>
                                        {(triggerProps: MenuButtonProps) => (
                                            <SplitButton
                                                icon={translating ? <Spinner size="tiny" /> : <TranslateRegular />}
                                                menuButton={{ ...triggerProps, 'aria-label': 'Choose Translate or Translate All' }}
                                                primaryActionButton={{
                                                    onClick: () => void machineTranslate(),
                                                    disabled: saving || translating || !canTranslate,
                                                    title:
                                                        mode === 'all'
                                                            ? 'Machine-translate the source into every missing language (Azure Translator)'
                                                            : 'Machine-translate the source into the target language (Azure Translator)',
                                                }}
                                                disabled={saving || translating}
                                            >
                                                {mode === 'all' ? 'Translate All' : 'Translate'}
                                            </SplitButton>
                                        )}
                                    </MenuTrigger>
                                    <MenuPopover>
                                        <MenuList>
                                            <MenuItemRadio name="mode" value="one">
                                                Translate
                                            </MenuItemRadio>
                                            <MenuItemRadio name="mode" value="all" disabled={missing.length === 0}>
                                                Translate All
                                            </MenuItemRadio>
                                        </MenuList>
                                    </MenuPopover>
                                </Menu>
                                <Button appearance="primary" disabled={saving || translating || !canSave} onClick={startSave}>
                                    {mode === 'all' ? 'Save all…' : 'Save…'}
                                </Button>
                            </DialogActions>
                        </DialogBody>
                    )}
                </DialogSurface>
            </Dialog>
            <ConfirmDialog
                open={confirm && mode === 'all'}
                title={missing.length === 1 ? 'Create 1 translation?' : `Create ${missing.length} translations?`}
                confirmLabel="Create"
                busy={saving}
                onConfirm={() => void saveAll()}
                onCancel={() => setConfirm(false)}
            >
                <Text>
                    Create these versions of content snippet <strong>'{group?.name}'</strong> on site <strong>'{site.name}'</strong>?
                </Text>
                <ul>
                    {missing.map((language) => (
                        <li key={language.id}>{siteLanguageLabel(language)}</li>
                    ))}
                </ul>
                {allSameAsSource.length > 0 && (
                    <MessageBar intent="warning">
                        <MessageBarBody>
                            Same as the source: {allSameAsSource.map((language) => siteLanguageLabel(language)).join(', ')}. Save anyway?
                        </MessageBarBody>
                    </MessageBar>
                )}
            </ConfirmDialog>
            <ConfirmDialog
                open={confirm && mode === 'one'}
                title={isNew ? 'Create translation?' : 'Update translation?'}
                confirmLabel={isNew ? 'Create' : 'Update'}
                busy={saving}
                onConfirm={() => void save()}
                onCancel={() => setConfirm(false)}
            >
                <Text>
                    {isNew ? 'Create' : 'Update'} the <strong>{targetLanguage ? siteLanguageLabel(targetLanguage) : ''}</strong> version of content
                    snippet <strong>'{group?.name}'</strong> on site <strong>'{site.name}'</strong>?
                </Text>
                {sameAsSource && (
                    <MessageBar intent="warning">
                        <MessageBarBody>The translation is the same as the source. Save it anyway?</MessageBarBody>
                    </MessageBar>
                )}
                {!isNew && existingTarget && (
                    <ChangeList changes={[{ field: 'value', label: 'Value', before: existingTarget.value, after: value }]} />
                )}
            </ConfirmDialog>
            <ConfirmDialog
                open={confirmDiscard !== null}
                title="Discard changes?"
                confirmLabel="Discard"
                cancelLabel="Keep editing"
                onConfirm={() => {
                    const action = confirmDiscard;
                    setConfirmDiscard(null);
                    action?.();
                }}
                onCancel={() => setConfirmDiscard(null)}
            >
                Your translation hasn't been saved.
            </ConfirmDialog>
        </>
    );
}
