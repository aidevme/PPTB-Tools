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
    MessageBar,
    MessageBarBody,
    Option,
    Spinner,
    Subtitle2,
    Tab,
    TabList,
    Table,
    TableBody,
    TableCell,
    TableHeader,
    TableHeaderCell,
    TableRow,
    Text,
    Textarea,
} from '@fluentui/react-components';
import {
    bundleIcon,
    ChevronDownRegular,
    ChevronUpRegular,
    DismissRegular,
    DocumentTextRegular,
    GridFilled,
    GridRegular,
    TableFilled,
    TableRegular,
    TranslateRegular,
} from '@fluentui/react-icons';
import { defaultTranslationSource, languageLabelById, siteLanguageLabel, typeLabel } from '../../../core';
import { translateSnippetValue } from '../../../services';
import { useTranslateMultipleRecordsDialogStyles } from '../../../styles';
import type { ContentSnippet, Site, SiteLanguage, SnippetDraft, SnippetGroup, WriteResult } from '../../../types';
import { ConfirmDialog } from './ConfirmDialog';
import { ProgressOverlay } from '../ProgressOverlay';
import { ValueEditor } from '../ValueEditor';

/** Props for {@link TranslateMultipleRecordsDialog}. */
export interface TranslateMultipleRecordsDialogProps {
    /** The checked snippets to translate; `null` closes the dialog. */
    groups: readonly SnippetGroup[] | null;
    /** The target language to preselect (the Missing filter's language); `null` preselects every active site language. */
    initialTargetId: string | null;
    site: Site;
    /** All site languages, for labels. */
    languages: readonly SiteLanguage[];
    /** The site's active languages: the possible targets. */
    activeLanguages: readonly SiteLanguage[];
    saving: boolean;
    onCreate: (draft: SnippetDraft) => Promise<WriteResult>;
    /** Called after every translation was created, before the dialog closes; the snippets have already been reloaded. */
    onSaved?: () => void;
    onClose: () => void;
}

/** One snippet in the dialog: its source version and the chosen target languages it has no version in yet. */
interface Row {
    group: SnippetGroup;
    source: ContentSnippet;
    targets: SiteLanguage[];
}

// Tab icons: outlined, filled on the selected tab.
const TableViewIcon = bundleIcon(TableFilled, TableRegular);
const CardsViewIcon = bundleIcon(GridFilled, GridRegular);

const keyOf = (name: string, languageId: string) => `${name}\u0000${languageId}`;

/**
 * Translation of several snippets at once, opened by the Translation status view's Translate button when more than
 * one row is checked. The user picks the target languages; every checked snippet gets a translation box for each of
 * them it has no version in yet, prefilled with the source text (the site's default language version, as in the
 * Translate dialog). **Translate** fills the boxes with Azure Translator's translations, for review; **Save all…**
 * creates the versions after one confirmation that lists every record, one by one, stopping at the first error; while
 * it runs, the dialogs are hidden behind a full-screen {@link ProgressOverlay} naming the snippet and language being
 * created, and after an error the dialog comes back with the error and the translations still missing.
 * Existing versions are never changed. Two tabs show the same translations: Table View (default; one row per snippet
 * and language, with the source and an editable translation) and Cards View (one card per snippet, with full editors;
 * each card collapses to its header with the chevron).
 */
export function TranslateMultipleRecordsDialog(props: TranslateMultipleRecordsDialogProps) {
    const { groups, initialTargetId, site, languages, activeLanguages, saving, onCreate, onSaved, onClose } = props;
    const styles = useTranslateMultipleRecordsDialogStyles();

    const [targetIds, setTargetIds] = useState<string[]>([]);
    // The translations typed or machine-translated so far, by snippet name and language; others still have the source text.
    const [values, setValues] = useState<Record<string, string>>({});
    const [translating, setTranslating] = useState<{ done: number; total: number } | null>(null);
    const [machineTranslated, setMachineTranslated] = useState(false);
    const [confirm, setConfirm] = useState(false);
    const [confirmDiscard, setConfirmDiscard] = useState<null | (() => void)>(null);
    const [errors, setErrors] = useState<string[]>([]);
    // Save all in progress: the dialogs are hidden and a full-screen spinner shows the record being created.
    const [progress, setProgress] = useState<{ done: number; total: number; name: string; language: string } | null>(null);
    // Table View: one row per snippet and language; Cards View: one card per snippet.
    const [view, setView] = useState<'table' | 'cards'>('table');
    // The snippet cards collapsed to their header (by snippet name); the typed translations are kept.
    const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => new Set());
    const toggleCollapsed = (name: string) =>
        setCollapsed((current) => {
            const next = new Set(current);
            if (next.has(name)) next.delete(name);
            else next.add(name);
            return next;
        });

    const openKey = groups ? groups.map((group) => group.name).join('\u0000') : null;
    // Start over when the dialog opens on other snippets.
    useEffect(() => {
        if (openKey === null) return;
        setTargetIds(
            initialTargetId ? [initialTargetId] : activeLanguages.filter((language) => language.id !== site.defaultLanguageId).map((l) => l.id),
        );
        setValues({});
        setMachineTranslated(false);
        setErrors([]);
        setCollapsed(new Set());
    }, [openKey, initialTargetId]);

    const { rows, noSource, complete } = useMemo(() => {
        const rows: Row[] = [];
        const noSource: string[] = [];
        const complete: string[] = [];
        for (const group of groups ?? []) {
            const source = defaultTranslationSource(group, site.defaultLanguageId);
            if (!source) {
                noSource.push(group.name);
                continue;
            }
            const targets = activeLanguages.filter(
                (language) => targetIds.includes(language.id) && language.id !== source.languageId && !group.byLanguage[language.id],
            );
            if (targets.length === 0) complete.push(group.name);
            else rows.push({ group, source, targets });
        }
        return { rows, noSource, complete };
    }, [groups, site.defaultLanguageId, activeLanguages, targetIds]);

    const valueOf = (row: Row, languageId: string) => values[keyOf(row.group.name, languageId)] ?? row.source.value;
    const total = rows.reduce((sum, row) => sum + row.targets.length, 0);
    const sameAsSource = rows.flatMap((row) =>
        row.targets.filter((language) => valueOf(row, language.id) === row.source.value).map((language) => `${row.group.name} (${language.code})`),
    );
    const dirty = Object.keys(values).length > 0;
    const busy = saving || translating !== null;

    const guard = (action: () => void) => {
        if (busy) return;
        if (dirty) setConfirmDiscard(() => action);
        else action();
    };

    // Translate: one Azure Translator request per snippet, into all its target languages; a failed snippet is reported
    // and the others still translate. Nothing is saved.
    const machineTranslate = async () => {
        setErrors([]);
        setTranslating({ done: 0, total: rows.length });
        const failures: string[] = [];
        const next: Record<string, string> = {};
        for (const [index, row] of rows.entries()) {
            try {
                const from = languages.find((language) => language.id === row.source.languageId)?.code ?? null;
                const result = await translateSnippetValue(
                    row.source.value,
                    row.source.type === 'html',
                    from,
                    row.targets.map((language) => language.code),
                );
                for (const language of row.targets) next[keyOf(row.group.name, language.id)] = result[language.code] ?? '';
            } catch (e) {
                failures.push(`${row.group.name}: ${e instanceof Error ? e.message : String(e)}`);
            }
            setTranslating({ done: index + 1, total: rows.length });
        }
        setValues((current) => ({ ...current, ...next }));
        setMachineTranslated(Object.keys(next).length > 0);
        setErrors(failures);
        setTranslating(null);
    };

    // Save all: creates the versions one by one; stops at the first failure (the created ones drop out of the dialog
    // when the snippets reload, so Save all can be clicked again for the rest).
    // The records are taken when the user confirms: the list reloads after every create, which changes `rows`.
    const saveAll = async () => {
        const items = rows.flatMap((row) =>
            row.targets.map((language) => ({
                language,
                draft: {
                    name: row.group.name,
                    displayName: row.source.displayName ?? '',
                    type: row.source.type,
                    value: valueOf(row, language.id),
                    languageId: language.id,
                } satisfies SnippetDraft,
            })),
        );
        setErrors([]);
        setConfirm(false);
        for (const [index, { language, draft }] of items.entries()) {
            setProgress({ done: index, total: items.length, name: draft.name, language: siteLanguageLabel(language) });
            const result = await onCreate(draft);
            if (!result.ok) {
                // Back to the dialog, which now lists only the translations still missing.
                setProgress(null);
                setErrors([`${draft.name} (${siteLanguageLabel(language)}): ${result.error}`]);
                return;
            }
        }
        setProgress(null);
        setValues({});
        onSaved?.();
        onClose();
    };

    const targetLabel = (() => {
        const chosen = activeLanguages.filter((language) => targetIds.includes(language.id));
        return chosen.length <= 2 ? chosen.map((language) => siteLanguageLabel(language)).join(', ') : `${chosen.length} languages`;
    })();

    return (
        <>
            <Dialog modalType="non-modal" open={groups !== null && progress === null} onOpenChange={(_e, data) => !data.open && guard(onClose)}>
                <DialogSurface className={styles.surface}>
                    {groups && (
                        <DialogBody className={styles.dialogBody}>
                            <DialogTitle
                                action={<Button appearance="subtle" aria-label="Close" icon={<DismissRegular />} onClick={() => guard(onClose)} />}
                            >
                                Translate {groups.length} snippets
                            </DialogTitle>
                            <DialogContent className={styles.content}>
                                {errors.length > 0 && (
                                    <MessageBar intent="error">
                                        <MessageBarBody>
                                            {errors.map((error) => (
                                                <div key={error}>{error}</div>
                                            ))}
                                        </MessageBarBody>
                                    </MessageBar>
                                )}
                                {machineTranslated && (
                                    <MessageBar intent="info">
                                        <MessageBarBody>
                                            Machine translated by Azure Translator: review the translations before saving.
                                        </MessageBarBody>
                                    </MessageBar>
                                )}
                                <div className={styles.toolbar}>
                                    <Field
                                        className={styles.targetField}
                                        label="Target languages"
                                        hint="Each checked snippet gets a translation for every chosen language it has no version in yet."
                                    >
                                        <Dropdown
                                            multiselect
                                            value={targetLabel}
                                            placeholder="Select languages"
                                            selectedOptions={targetIds}
                                            onOptionSelect={(_e, data) => {
                                                // Typed translations are kept per language, so changing the targets loses nothing.
                                                setTargetIds(data.selectedOptions);
                                            }}
                                        >
                                            {activeLanguages.map((language) => (
                                                <Option key={language.id} value={language.id} text={siteLanguageLabel(language)}>
                                                    {siteLanguageLabel(language)}
                                                </Option>
                                            ))}
                                        </Dropdown>
                                    </Field>
                                    <Text className={styles.summary}>
                                        {total === 1 ? '1 translation' : `${total} translations`} to create for{' '}
                                        {rows.length === 1 ? '1 snippet' : `${rows.length} snippets`}
                                    </Text>
                                </div>
                                {complete.length > 0 && (
                                    <MessageBar intent="success">
                                        <MessageBarBody>Already translated into the chosen languages: {complete.join(', ')}.</MessageBarBody>
                                    </MessageBar>
                                )}
                                {noSource.length > 0 && (
                                    <MessageBar intent="warning">
                                        <MessageBarBody>No active version to translate from: {noSource.join(', ')}.</MessageBarBody>
                                    </MessageBar>
                                )}
                                <TabList selectedValue={view} onTabSelect={(_e, data) => setView(data.value === 'cards' ? 'cards' : 'table')}>
                                    <Tab value="table" icon={<TableViewIcon />}>
                                        Table View
                                    </Tab>
                                    <Tab value="cards" icon={<CardsViewIcon />}>
                                        Cards View
                                    </Tab>
                                </TabList>
                                {view === 'table' && rows.length > 0 && (
                                    <Table size="small" className={styles.table} aria-label="Translations to create">
                                        <TableHeader>
                                            <TableRow>
                                                <TableHeaderCell className={styles.nameColumn}>Snippet</TableHeaderCell>
                                                <TableHeaderCell className={styles.languageColumn}>Language</TableHeaderCell>
                                                <TableHeaderCell>Source</TableHeaderCell>
                                                <TableHeaderCell>Translation</TableHeaderCell>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {rows.flatMap((row) =>
                                                row.targets.map((language) => (
                                                    <TableRow key={keyOf(row.group.name, language.id)}>
                                                        <TableCell className={styles.nameColumn}>
                                                            <div className={styles.cellStack}>
                                                                <Text weight="semibold" className={styles.wrap}>
                                                                    {row.group.name}
                                                                </Text>
                                                                <Caption1 className={styles.hint}>{typeLabel(row.source.type)}</Caption1>
                                                            </div>
                                                        </TableCell>
                                                        <TableCell className={styles.languageColumn}>{siteLanguageLabel(language)}</TableCell>
                                                        <TableCell>
                                                            <Text className={styles.sourceText} title={row.source.value}>
                                                                {row.source.value}
                                                            </Text>
                                                        </TableCell>
                                                        <TableCell>
                                                            <Textarea
                                                                className={styles.translation}
                                                                textarea={{ className: row.source.type === 'html' ? styles.code : undefined }}
                                                                aria-label={`${row.group.name}, ${siteLanguageLabel(language)}`}
                                                                resize="vertical"
                                                                rows={2}
                                                                value={valueOf(row, language.id)}
                                                                onChange={(_e, data) =>
                                                                    setValues((current) => ({
                                                                        ...current,
                                                                        [keyOf(row.group.name, language.id)]: data.value,
                                                                    }))
                                                                }
                                                            />
                                                        </TableCell>
                                                    </TableRow>
                                                )),
                                            )}
                                        </TableBody>
                                    </Table>
                                )}
                                {view === 'cards' && (
                                    <div className={styles.cards}>
                                        {rows.map((row) => (
                                            <Card
                                                key={row.group.name}
                                                className={styles.card}
                                                appearance="outline"
                                                role="region"
                                                aria-label={row.group.name}
                                            >
                                                <CardHeader
                                                    image={
                                                        <span className={styles.cardIcon} aria-hidden="true">
                                                            <DocumentTextRegular />
                                                        </span>
                                                    }
                                                    header={
                                                        <div className={styles.cardTitle}>
                                                            <Subtitle2 as="h3">{row.group.name}</Subtitle2>
                                                            <Badge appearance="tint" color="informative">
                                                                {typeLabel(row.source.type)}
                                                            </Badge>
                                                            <Badge appearance="tint" color="brand">
                                                                {row.targets.length} missing
                                                            </Badge>
                                                        </div>
                                                    }
                                                    description={
                                                        <Caption1 className={styles.hint}>
                                                            From {languageLabelById(languages, row.source.languageId)}
                                                        </Caption1>
                                                    }
                                                    action={
                                                        <Button
                                                            appearance="subtle"
                                                            icon={collapsed.has(row.group.name) ? <ChevronDownRegular /> : <ChevronUpRegular />}
                                                            aria-label={
                                                                collapsed.has(row.group.name)
                                                                    ? `Expand ${row.group.name}`
                                                                    : `Collapse ${row.group.name}`
                                                            }
                                                            aria-expanded={!collapsed.has(row.group.name)}
                                                            onClick={() => toggleCollapsed(row.group.name)}
                                                        />
                                                    }
                                                />
                                                {!collapsed.has(row.group.name) && (
                                                    <>
                                                        <ValueEditor label="Source (read-only)" type={row.source.type} value={row.source.value} />
                                                        {row.targets.map((language) => (
                                                            <ValueEditor
                                                                key={language.id}
                                                                label={siteLanguageLabel(language)}
                                                                type={row.source.type}
                                                                value={valueOf(row, language.id)}
                                                                onChange={(next) =>
                                                                    setValues((current) => ({
                                                                        ...current,
                                                                        [keyOf(row.group.name, language.id)]: next,
                                                                    }))
                                                                }
                                                            />
                                                        ))}
                                                    </>
                                                )}
                                            </Card>
                                        ))}
                                    </div>
                                )}
                            </DialogContent>
                            <DialogActions>
                                <Button appearance="secondary" disabled={busy} onClick={() => guard(onClose)}>
                                    Cancel
                                </Button>
                                <Button
                                    icon={translating ? <Spinner size="tiny" /> : <TranslateRegular />}
                                    disabled={busy || rows.length === 0}
                                    title="Machine-translate every source into its missing languages (Azure Translator)"
                                    onClick={() => void machineTranslate()}
                                >
                                    {translating ? `Translating ${translating.done} of ${translating.total}…` : 'Translate'}
                                </Button>
                                <Button appearance="primary" disabled={busy || total === 0} onClick={() => setConfirm(true)}>
                                    Save all…
                                </Button>
                            </DialogActions>
                        </DialogBody>
                    )}
                </DialogSurface>
            </Dialog>
            <ProgressOverlay
                open={progress !== null}
                label={progress ? `Creating translation ${progress.done + 1} of ${progress.total}` : ''}
                current={progress?.name}
                detail={progress?.language}
                done={progress?.done ?? 0}
                total={progress?.total ?? 0}
            />
            <ConfirmDialog
                open={confirm}
                title={total === 1 ? 'Create 1 translation?' : `Create ${total} translations?`}
                confirmLabel="Create"
                busy={saving}
                onConfirm={() => void saveAll()}
                onCancel={() => setConfirm(false)}
            >
                <Text>
                    Create these content snippet versions on site <strong>'{site.name}'</strong>?
                </Text>
                <ul>
                    {rows.flatMap((row) =>
                        row.targets.map((language) => (
                            <li key={keyOf(row.group.name, language.id)}>
                                <strong>{row.group.name}</strong>: {siteLanguageLabel(language)}
                            </li>
                        )),
                    )}
                </ul>
                {sameAsSource.length > 0 && (
                    <MessageBar intent="warning">
                        <MessageBarBody>
                            {sameAsSource.length === 1 ? '1 translation is' : `${sameAsSource.length} translations are`} the same as the source. Save
                            anyway?
                        </MessageBarBody>
                    </MessageBar>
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
                Your translations haven't been saved.
            </ConfirmDialog>
        </>
    );
}
