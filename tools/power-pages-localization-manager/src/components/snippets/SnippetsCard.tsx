import { useEffect, useMemo, useState } from 'react';
import {
    Badge,
    Button,
    Caption1,
    Card,
    CardHeader,
    MessageBar,
    MessageBarActions,
    MessageBarBody,
    Spinner,
    Subtitle1,
    Tab,
    TabList,
    Text,
    Tooltip,
} from '@fluentui/react-components';
import {
    AddRegular,
    bundleIcon,
    ChevronDownRegular,
    ChevronUpRegular,
    DocumentTextRegular,
    TableFilled,
    TableRegular,
    TranslateFilled,
    TranslateRegular,
} from '@fluentui/react-icons';
import {
    buildLanguageColumns,
    DEFAULT_PAGE_SIZE,
    DEFAULT_SNIPPET_FILTERS,
    exportFileName,
    filterGroups,
    filterRecords,
    groupSnippets,
    paginate,
    recordExportRows,
    sortGroups,
    sortRecords,
    statusExportRows,
} from '../../core';
import type { EnvironmentLanguagesState, ExcelExportState, ExcelImportState, SiteContentState, SitesState, SnippetActions } from '../../hooks';
import { useSnippetsCardStyles, useSectionCardStyles } from '../../styles';
import type {
    ContentSnippet,
    DataModel,
    SnippetFilters,
    SnippetGroup,
    SnippetListView,
    SnippetRecordSortColumn,
    SnippetSortColumn,
} from '../../types';
import type { SnippetFormMode } from '../apps/ContentSnippetApp';
import { ContentSnippetToolbar } from '../layout/toolbars/ContentSnippetToolbar';
import { DeleteSnippetsDialog } from '../shared/dialogs/DeleteSnippetsDialog';
import { ImportFileDialog } from '../shared/dialogs/ImportFileDialog';
import { ImportSnippetsDialog } from '../shared/dialogs/ImportSnippetsDialog';
import { RenameDialog } from './RenameDialog';
import { SnippetDetailDrawer } from './SnippetDetailDrawer';
import { SnippetRecordTable } from './SnippetRecordTable';
import { SnippetTable } from './SnippetTable';
import { SnippetTableFooter } from './SnippetTableFooter';
import { SnippetToolbar } from './SnippetToolbar';
import { TranslateDialog } from '../shared/dialogs/TranslateDialog';
import { TranslateMultipleRecordsDialog } from '../shared/dialogs/TranslateMultipleRecordsDialog';

// Tab icons: outlined, filled on the selected tab.
const RecordsIcon = bundleIcon(TableFilled, TableRegular);
const TranslationStatusIcon = bundleIcon(TranslateFilled, TranslateRegular);

/** Props for {@link SnippetsCard}. */
export interface SnippetsCardProps {
    /** State from `useSites`. */
    sites: SitesState;
    /** State from `useSiteContent`. */
    content: SiteContentState;
    /** Actions from `useSnippetActions`. */
    actions: SnippetActions;
    /** State from `useEnvironmentLanguages`: the languages shown as status columns, including site languages that aren't enabled (FR-22). */
    environment: EnvironmentLanguagesState;
    /** State and action from `useExcelExport`, for the command bar's Export to Excel. */
    excel: ExcelExportState;
    /** State and actions from `useExcelImport`, for the command bar's Import and its preview. */
    excelImport: ExcelImportState;
    /**
     * Opens the content snippet record page (`ContentSnippetApp`) for a new snippet or one version.
     *
     * @param mode - New snippet or the version to edit.
     * @param returnToName - The snippet whose details panel was open, to reopen when the page is left without saving.
     */
    onOpenRecord: (mode: SnippetFormMode, returnToName: string | null) => void;
    /**
     * Opens the translation status record page (`TranslationStatusApp`) for a snippet name: a row of the Translation
     * status view was clicked.
     *
     * @param name - The snippet name.
     */
    onOpenStatusRecord: (name: string) => void;
    /** A snippet to show in the details panel (after a save, or when coming back from the record page); a new object reopens it. */
    focusName: { name: string } | null;
    /** The selected site's data model (shown in the Portal details card). Snippets are shown only for `enhanced`. */
    dataModel: DataModel;
}

/**
 * Phase 2: the content snippet list of the site selected in the Portal details card, with translation status, and the create, update, translate
 * and rename flows.
 */
export function SnippetsCard({ sites, content, actions, environment, excel, excelImport, onOpenRecord, onOpenStatusRecord, focusName, dataModel }: SnippetsCardProps) {
    const styles = useSnippetsCardStyles();
    const cardStyles = useSectionCardStyles();
    const site = sites.selectedSite;
    const [filters, setFilters] = useState<SnippetFilters>(DEFAULT_SNIPPET_FILTERS);
    const [sortColumn, setSortColumn] = useState<SnippetSortColumn>('name');
    const [sortDirection, setSortDirection] = useState<'ascending' | 'descending'>('ascending');
    const [detailName, setDetailName] = useState<string | null>(null);
    const [translate, setTranslate] = useState<{ name: string; targetId: string | null } | null>(null);
    // The snippets the Translate multiple records dialog is open on (several checked rows), and the language to preselect.
    const [translateMany, setTranslateMany] = useState<{ names: readonly string[]; targetId: string | null } | null>(null);
    const [renameName, setRenameName] = useState<string | null>(null);
    const [pageIndex, setPageIndex] = useState(0);
    const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
    const [checked, setChecked] = useState<ReadonlySet<string>>(() => new Set());
    const [view, setView] = useState<SnippetListView>('records');
    const [recordSortColumn, setRecordSortColumn] = useState<SnippetRecordSortColumn>('name');
    const [recordSortDirection, setRecordSortDirection] = useState<'ascending' | 'descending'>('ascending');
    const [checkedRecords, setCheckedRecords] = useState<ReadonlySet<string>>(() => new Set());
    const [deleting, setDeleting] = useState<readonly ContentSnippet[]>([]);
    const [expanded, setExpanded] = useState(true);

    const activeLanguages = useMemo(() => content.siteLanguages.filter((language) => language.isActive), [content.siteLanguages]);
    const groups = useMemo(() => groupSnippets(content.snippets, site?.defaultLanguageId ?? null), [content.snippets, site?.defaultLanguageId]);
    const visible = useMemo(
        () => sortGroups(filterGroups(groups, filters, activeLanguages), sortColumn, sortDirection),
        [groups, filters, activeLanguages, sortColumn, sortDirection],
    );
    const page = useMemo(() => paginate(visible, pageIndex, pageSize), [visible, pageIndex, pageSize]);
    const visibleRecords = useMemo(
        () => sortRecords(filterRecords(content.snippets, filters), recordSortColumn, recordSortDirection, content.siteLanguages),
        [content.snippets, filters, recordSortColumn, recordSortDirection, content.siteLanguages],
    );
    const recordPage = useMemo(() => paginate(visibleRecords, pageIndex, pageSize), [visibleRecords, pageIndex, pageSize]);
    // Checked record ids that still exist.
    const checkedRecordIds = useMemo<ReadonlySet<string>>(
        () => new Set(content.snippets.filter((snippet) => checkedRecords.has(snippet.id)).map((snippet) => snippet.id)),
        [content.snippets, checkedRecords],
    );
    // Checked names that still exist (a rename or reload can remove some).
    const checkedNames = useMemo<ReadonlySet<string>>(
        () => new Set(groups.filter((group) => checked.has(group.name)).map((group) => group.name)),
        [groups, checked],
    );

    // Show the snippet the record page saved or came back from.
    useEffect(() => {
        if (focusName) setDetailName(focusName.name);
    }, [focusName]);
    // The record page replaces the list; the details panel closes and reopens when the page is left.
    const openRecord = (mode: SnippetFormMode) => {
        onOpenRecord(mode, detailName);
        setDetailName(null);
    };

    // Back to the first page when the list changes shape; a new site (chosen here or in Portal languages) also clears
    // the checked rows, the filters and the open details panel.
    useEffect(() => setPageIndex(0), [filters, sortColumn, sortDirection, recordSortColumn, recordSortDirection, view, site?.id]);
    useEffect(() => {
        setChecked(new Set());
        setCheckedRecords(new Set());
        setDetailName(null);
        setFilters(DEFAULT_SNIPPET_FILTERS);
    }, [site?.id]);

    // What Delete removes: the checked records, or in the status view every record of the checked snippet names.
    const deleteCandidates = useMemo(
        () =>
            view === 'records'
                ? content.snippets.filter((snippet) => checkedRecordIds.has(snippet.id))
                : content.snippets.filter((snippet) => checkedNames.has(snippet.name)),
        [view, content.snippets, checkedRecordIds, checkedNames],
    );

    // Checkbox helpers shared by both views: the status view checks snippet names, the records view record ids.
    const toggleOne = (setter: typeof setChecked) => (key: string) =>
        setter((current) => {
            const next = new Set(current);
            if (next.has(key)) next.delete(key);
            else next.add(key);
            return next;
        });
    const toggleMany = (setter: typeof setChecked) => (keys: readonly string[], value: boolean) =>
        setter((current) => {
            const next = new Set(current);
            for (const key of keys) {
                if (value) next.add(key);
                else next.delete(key);
            }
            return next;
        });

    // Every environment language (on the site or not), then site languages the environment doesn't enable.
    const languageColumns = useMemo(
        () => buildLanguageColumns(environment.languages, environment.status === 'loaded', activeLanguages, site?.defaultLanguageId ?? null),
        [environment.languages, environment.status, activeLanguages, site?.defaultLanguageId],
    );
    // What Export to Excel writes: the checked rows of the current view, or every row matching the filters (all pages).
    const exportChecked = view === 'records' ? checkedRecordIds.size > 0 : checkedNames.size > 0;
    const exportCount =
        view === 'records' ? (exportChecked ? checkedRecordIds.size : visibleRecords.length) : exportChecked ? checkedNames.size : visible.length;
    const onExport = () => {
        if (!site) return;
        const fileName = exportFileName(site.name, view);
        if (view === 'records') {
            const records = exportChecked
                ? sortRecords(
                      content.snippets.filter((snippet) => checkedRecordIds.has(snippet.id)),
                      recordSortColumn,
                      recordSortDirection,
                      content.siteLanguages,
                  )
                : visibleRecords;
            void excel.exportRows(fileName, 'Content snippets', recordExportRows(records, content.siteLanguages, site.name), 'records');
        } else {
            const exported = exportChecked
                ? sortGroups(
                      groups.filter((group) => checkedNames.has(group.name)),
                      sortColumn,
                      sortDirection,
                  )
                : visible;
            void excel.exportRows(fileName, 'Translation status', statusExportRows(exported, languageColumns), 'snippets');
        }
    };
    const findGroup = (name: string | null) => (name === null ? null : (groups.find((group) => group.name === name) ?? null));

    const onRecordSort = (column: SnippetRecordSortColumn) => {
        if (column === recordSortColumn) setRecordSortDirection((direction) => (direction === 'ascending' ? 'descending' : 'ascending'));
        else {
            setRecordSortColumn(column);
            setRecordSortDirection('ascending');
        }
    };
    const onSort = (column: SnippetSortColumn) => {
        if (column === sortColumn) setSortDirection((direction) => (direction === 'ascending' ? 'descending' : 'ascending'));
        else {
            setSortColumn(column);
            setSortDirection('ascending');
        }
    };
    const openTranslate = (group: SnippetGroup, targetId?: string) => {
        setDetailName(null);
        setTranslate({ name: group.name, targetId: targetId ?? null });
    };

    const loading = content.status === 'loading' && content.snippets.length === 0;

    return (
        <Card className={cardStyles.card}>
            <CardHeader
                image={
                    <span className={styles.headerIcon} aria-hidden="true">
                        <DocumentTextRegular />
                    </span>
                }
                header={
                    <div className={styles.titleRow}>
                        <Subtitle1 as="h2">Content snippets</Subtitle1>
                        {site && dataModel === 'enhanced' && content.status === 'loaded' && (
                            <Badge appearance="tint" color="brand" shape="rounded">
                                {content.snippets.length === 1 ? '1 record' : `${content.snippets.length} records`}
                            </Badge>
                        )}
                    </div>
                }
                description={
                    <Caption1 className={styles.hint}>
                        The text and HTML snippets a Power Pages site shows in its pages and templates, one record per language.
                    </Caption1>
                }
                action={
                    <Button
                        appearance="subtle"
                        icon={expanded ? <ChevronUpRegular /> : <ChevronDownRegular />}
                        aria-label={expanded ? 'Collapse content snippets' : 'Expand content snippets'}
                        aria-expanded={expanded}
                        onClick={() => setExpanded((value) => !value)}
                    />
                }
            />
            {expanded && (
                <div className={styles.body}>
                    {dataModel === 'standard' && (
                        <Text className={styles.hint}>The selected site uses the standard data model, which isn&apos;t supported yet.</Text>
                    )}
                    {dataModel === 'enhanced' && (
                        <>
                            {!site && (
                                <Text className={styles.hint}>
                                    {sites.status === 'loading'
                                        ? 'Loading Power Pages sites…'
                                        : sites.status === 'loaded' && sites.sites.length === 0
                                          ? 'No Power Pages sites on the enhanced data model were found in this environment.'
                                          : 'Select a site in Portal details to see its content snippets.'}
                                </Text>
                            )}

                            {site && content.status === 'error' && (
                                <MessageBar intent="error">
                                    <MessageBarBody>{content.error}</MessageBarBody>
                                    <MessageBarActions>
                                        <Button onClick={() => void content.reload()}>Try again</Button>
                                    </MessageBarActions>
                                </MessageBar>
                            )}
                            {loading && (
                                <div className={styles.centered}>
                                    <Spinner label="Loading content snippets…" />
                                </div>
                            )}

                            {site && content.status !== 'error' && !loading && content.status !== 'idle' && (
                                <>
                                    <TabList
                                        selectedValue={view}
                                        onTabSelect={(_e, data) => setView(data.value as SnippetListView)}
                                        aria-label="Snippet list layout"
                                    >
                                        <Tooltip
                                            content="One row per content snippet record, like the Power Pages Management app."
                                            relationship="description"
                                            withArrow
                                        >
                                            <Tab value="records" icon={<RecordsIcon />}>
                                                Records
                                            </Tab>
                                        </Tooltip>
                                        <Tooltip
                                            content="One row per snippet name, with its translation status in every language and the missing-translation filters."
                                            relationship="description"
                                            withArrow
                                        >
                                            <Tab value="status" icon={<TranslationStatusIcon />}>
                                                Translation status
                                            </Tab>
                                        </Tooltip>
                                    </TabList>
                                    <ContentSnippetToolbar
                                        deleteCount={deleteCandidates.length}
                                        busy={content.status === 'loading' || actions.saving}
                                        onNew={view === 'records' ? () => openRecord({ kind: 'create' }) : undefined}
                                        onDelete={view === 'records' ? () => setDeleting(deleteCandidates) : undefined}
                                        onRefresh={() => void content.reload()}
                                        onTranslate={
                                            view === 'status'
                                                ? () => {
                                                      // In list order; preselect the language of the "Missing" filter, when one is chosen.
                                                      const checkedGroups = sortGroups(
                                                          groups.filter((candidate) => checkedNames.has(candidate.name)),
                                                          sortColumn,
                                                          sortDirection,
                                                      );
                                                      if (checkedGroups.length === 1)
                                                          openTranslate(checkedGroups[0], filters.missingLanguageId ?? undefined);
                                                      else if (checkedGroups.length > 1) {
                                                          setDetailName(null);
                                                          setTranslateMany({
                                                              names: checkedGroups.map((group) => group.name),
                                                              targetId: filters.missingLanguageId,
                                                          });
                                                      }
                                                  }
                                                : undefined
                                        }
                                        translateCount={checkedNames.size}
                                        onImport={view === 'records' ? excelImport.open : undefined}
                                        exportCount={exportCount}
                                        exportChecked={exportChecked}
                                        exporting={excel.exporting}
                                        onExport={view === 'records' ? onExport : undefined}
                                    />
                                    <SnippetToolbar view={view} filters={filters} languages={activeLanguages} onChange={setFilters} />
                                    {groups.length === 0 ? (
                                        <MessageBar intent="info">
                                            <MessageBarBody>This site has no content snippets yet.</MessageBarBody>
                                            <MessageBarActions>
                                                <Button icon={<AddRegular />} onClick={() => openRecord({ kind: 'create' })}>
                                                    New snippet
                                                </Button>
                                            </MessageBarActions>
                                        </MessageBar>
                                    ) : (view === 'records' ? visibleRecords.length : visible.length) === 0 ? (
                                        <MessageBar intent="info">
                                            <MessageBarBody>No snippets match the filters.</MessageBarBody>
                                            <MessageBarActions>
                                                <Button onClick={() => setFilters(DEFAULT_SNIPPET_FILTERS)}>Clear filters</Button>
                                            </MessageBarActions>
                                        </MessageBar>
                                    ) : (
                                        <>
                                            {view === 'records' ? (
                                                <>
                                                    <SnippetRecordTable
                                                        records={recordPage.items}
                                                        languages={content.siteLanguages}
                                                        siteName={site.name}
                                                        siteUrl={site.url}
                                                        sortColumn={recordSortColumn}
                                                        sortDirection={recordSortDirection}
                                                        onSort={onRecordSort}
                                                        selectedName={detailName}
                                                        onSelect={(record) => setDetailName(record.name)}
                                                        onEdit={(record) => openRecord({ kind: 'edit', snippet: record })}
                                                        onFilterLanguage={(language) => setFilters((current) => ({ ...current, language }))}
                                                        checkedIds={checkedRecordIds}
                                                        onToggleChecked={toggleOne(setCheckedRecords)}
                                                        onToggleAllChecked={toggleMany(setCheckedRecords)}
                                                    />
                                                    <SnippetTableFooter
                                                        start={recordPage.start}
                                                        end={recordPage.end}
                                                        total={recordPage.total}
                                                        itemLabel={['record', 'records']}
                                                        pageIndex={recordPage.pageIndex}
                                                        pageCount={recordPage.pageCount}
                                                        pageSize={pageSize}
                                                        selectedCount={checkedRecordIds.size}
                                                        onPageChange={setPageIndex}
                                                        onPageSizeChange={(size) => {
                                                            setPageSize(size);
                                                            setPageIndex(0);
                                                        }}
                                                        onClearSelection={() => setCheckedRecords(new Set())}
                                                    />
                                                </>
                                            ) : (
                                                <>
                                                    <SnippetTable
                                                        groups={page.items}
                                                        languageColumns={languageColumns}
                                                        sortColumn={sortColumn}
                                                        sortDirection={sortDirection}
                                                        onSort={onSort}
                                                        selectedName={detailName}
                                                        onSelect={(group) => onOpenStatusRecord(group.name)}
                                                        onTranslate={openTranslate}
                                                        checkedNames={checkedNames}
                                                        onToggleChecked={toggleOne(setChecked)}
                                                        onToggleAllChecked={toggleMany(setChecked)}
                                                    />
                                                    <SnippetTableFooter
                                                        start={page.start}
                                                        end={page.end}
                                                        total={page.total}
                                                        pageIndex={page.pageIndex}
                                                        pageCount={page.pageCount}
                                                        pageSize={pageSize}
                                                        selectedCount={checkedNames.size}
                                                        onPageChange={setPageIndex}
                                                        onPageSizeChange={(size) => {
                                                            setPageSize(size);
                                                            setPageIndex(0);
                                                        }}
                                                        onClearSelection={() => setChecked(new Set())}
                                                    />
                                                </>
                                            )}
                                        </>
                                    )}
                                </>
                            )}
                        </>
                    )}
                </div>
            )}

            {site && (
                <>
                    <SnippetDetailDrawer
                        group={findGroup(detailName)}
                        languages={content.siteLanguages}
                        activeLanguages={activeLanguages}
                        onClose={() => setDetailName(null)}
                        onEdit={(snippet) => openRecord({ kind: 'edit', snippet })}
                        onTranslate={openTranslate}
                        onRename={(group) => setRenameName(group.name)}
                    />
                    <TranslateDialog
                        group={translate ? findGroup(translate.name) : null}
                        initialTargetId={translate?.targetId ?? null}
                        site={site}
                        languages={content.siteLanguages}
                        activeLanguages={activeLanguages}
                        environmentLanguages={environment.languages}
                        saving={actions.saving}
                        onCreate={actions.create}
                        onUpdate={actions.update}
                        onSaved={() => {
                            // The translated snippet is done: clear the selection (the save has already reloaded the list).
                            setChecked(new Set());
                            setCheckedRecords(new Set());
                        }}
                        onClose={() => setTranslate(null)}
                    />
                    <TranslateMultipleRecordsDialog
                        groups={
                            translateMany
                                ? translateMany.names.map((name) => findGroup(name)).filter((group): group is SnippetGroup => group !== null)
                                : null
                        }
                        initialTargetId={translateMany?.targetId ?? null}
                        site={site}
                        languages={content.siteLanguages}
                        activeLanguages={activeLanguages}
                        saving={actions.saving}
                        onCreate={actions.create}
                        onSaved={() => {
                            // The translated snippets are done: clear the selection (the saves have already reloaded the list).
                            setChecked(new Set());
                            setCheckedRecords(new Set());
                        }}
                        onClose={() => setTranslateMany(null)}
                    />
                    <DeleteSnippetsDialog
                        records={deleting}
                        site={site}
                        languages={content.siteLanguages}
                        saving={actions.saving}
                        onDelete={actions.remove}
                        onDeleted={() => {
                            setCheckedRecords(new Set());
                            setChecked(new Set());
                        }}
                        onClose={() => setDeleting([])}
                    />
                    <ImportFileDialog
                        open={excelImport.fileDialogOpen}
                        site={site}
                        reading={excelImport.reading}
                        error={excelImport.error}
                        onBrowse={() => void excelImport.browse()}
                        onDropFile={(file) => void excelImport.loadFile(file)}
                        onCancel={excelImport.cancel}
                    />
                    <ImportSnippetsDialog
                        preview={excelImport.preview}
                        site={site}
                        languages={content.siteLanguages}
                        saving={actions.saving}
                        onImport={actions.importSnippets}
                        onClose={excelImport.close}
                    />
                    <RenameDialog
                        group={findGroup(renameName)}
                        site={site}
                        languages={content.siteLanguages}
                        snippets={content.snippets}
                        saving={actions.saving}
                        onRename={actions.rename}
                        onRenamed={(name) => setDetailName(name)}
                        onClose={() => setRenameName(null)}
                    />
                </>
            )}
        </Card>
    );
}
