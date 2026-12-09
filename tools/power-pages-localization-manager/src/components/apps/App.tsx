import { useState } from 'react';
import { Button, MessageBar, MessageBarActions, MessageBarBody, MessageBarTitle, Spinner } from '@fluentui/react-components';
import {
    type LoadStatus,
    useConnection,
    useEnvironmentLanguages,
    useExcelExport,
    useExcelImport,
    useSiteContent,
    useSites,
    useSnippetActions,
    useStagedReveal,
    useToolSettings,
} from '../../hooks';
import { isHostAvailable } from '../../services';
import { useAppStyles } from '../../styles';
import { groupSnippets } from '../../core';
import type { DataModel } from '../../types';
import { Footer } from '../layout/footers/Footer';
import { Header } from '../layout/headers/Header';
import { SettingsPanel } from '../layout/panels/settingspanel/SettingsPanel';
import { SnippetsCard } from '../snippets/SnippetsCard';
import { ContentSnippetApp, type SnippetFormMode } from './ContentSnippetApp';
import { EnvironmentLanguagesApp } from './EnvironmentLanguagesApp';
import { PortalDetailsApp } from './PortalDetailsApp';
import { PortalLanguagesApp } from './PortalLanguagesApp';
import { TranslationStatusApp } from './TranslationStatusApp';

/** True once a load has finished, successfully or not. */
const isSettled = (status: LoadStatus) => status === 'loaded' || status === 'error';

/** The open content snippet record page. */
interface OpenRecord {
    /** A new snippet, or the id of the record to edit (looked up in the loaded snippets, so saves and reloads show). */
    target: { kind: 'create' } | { kind: 'edit'; id: string };
    /** The snippet whose details panel to reopen when the page is left without saving. */
    returnToName: string | null;
    /** Raised by Refresh so the form resets to the reloaded record. */
    version: number;
}

/**
 * The tool's main page: wires the hooks together and renders the header, the environment languages, the portal
 * details (site and data model), the portal languages and content snippets, and the footer. Opening a snippet record (its name, or New) shows the record page
 * (`ContentSnippetApp`, with its own command bar) in place of the lists; the lists stay mounted, so filters, sort, paging and checked rows are
 * kept when the page is left.
 */
export function App() {
    const styles = useAppStyles();
    const { connection, isLoading } = useConnection();
    const environment = useEnvironmentLanguages(connection);
    const sites = useSites(connection);
    const baseLanguageCode = environment.languages.find((language) => language.isBase)?.code ?? null;
    const content = useSiteContent(sites.selectedSite, baseLanguageCode);
    const actions = useSnippetActions(sites.selectedSite, content.reload);
    const excel = useExcelExport();
    const excelImport = useExcelImport(sites.selectedSite, content.snippets, content.siteLanguages);
    const [record, setRecord] = useState<OpenRecord | null>(null);
    // The snippet name whose translation status record page is open. A version opened from it shows the content
    // snippet record page on top; leaving that page comes back here.
    const [statusName, setStatusName] = useState<string | null>(null);
    const [focusName, setFocusName] = useState<{ name: string } | null>(null);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const { toolSettings, loaded: settingsLoaded, saveToolSettings } = useToolSettings();
    const site = sites.selectedSite;
    // The selected site's data model (from its site record). Portal languages and Content snippets show nothing for a
    // standard site; an unknown data model is treated as enhanced, since the sites are listed from the mspp_* tables.
    const dataModel: DataModel = site?.dataModel === 'standard' ? 'standard' : 'enhanced';
    // The sections appear one by one: Portal details once the environment languages have loaded, Portal languages once
    // the sites have, and Content snippets once the selected site's languages and snippets have (or there's no site).
    const revealed = useStagedReveal(
        [isSettled(environment.status), isSettled(sites.status), !site || isSettled(content.status)],
        connection?.id ?? null,
    );
    const recordSnippet =
        record?.target.kind === 'edit' ? (content.snippets.find((snippet) => snippet.id === (record.target as { id: string }).id) ?? null) : null;
    const recordMode: SnippetFormMode | null = !record
        ? null
        : record.target.kind === 'create'
          ? { kind: 'create' }
          : recordSnippet
            ? { kind: 'edit', snippet: recordSnippet }
            : null;
    const statusGroup =
        statusName === null
            ? null
            : (groupSnippets(
                  content.snippets.filter((snippet) => snippet.name === statusName),
                  site?.defaultLanguageId ?? null,
              )[0] ?? null);
    const activeSiteLanguages = content.siteLanguages.filter((language) => language.isActive);
    const recordKey = record ? `${record.target.kind === 'edit' ? record.target.id : 'create'}:${record.version}` : null;
    const openRecord = (target: OpenRecord['target'], returnToName: string | null) =>
        setRecord((current) => ({ target, returnToName, version: (current?.version ?? 0) + 1 }));
    // Back to the list. Leaving without saving reopens the details panel the page was opened from (if any); after a
    // save the list shows without a panel.
    const closeRecord = (saved = false) => {
        const name = saved ? null : (record?.returnToName ?? null);
        setRecord(null);
        if (name) setFocusName({ name });
    };

    const busy = environment.status === 'loading' || sites.status === 'loading' || content.status === 'loading' || actions.saving;
    const refresh = () => {
        environment.reload();
        sites.reload();
        void content.reload();
    };

    return (
        <div className={styles.root}>
            <Header connection={connection} busy={busy} onRefresh={refresh} onOpenSettings={() => setSettingsOpen(true)} />
            <SettingsPanel
                open={settingsOpen}
                onClose={() => setSettingsOpen(false)}
                settings={toolSettings}
                loaded={settingsLoaded}
                onSave={saveToolSettings}
            />
            {isLoading ? (
                <Spinner label="Connecting…" />
            ) : !isHostAvailable() ? (
                <MessageBar intent="warning">
                    <MessageBarBody>
                        <MessageBarTitle>Running outside Power Platform ToolBox</MessageBarTitle>
                        The PPTB APIs aren't available in a regular browser tab. Load the tool in PPTB to connect to an environment.
                    </MessageBarBody>
                </MessageBar>
            ) : !connection ? (
                <MessageBar intent="info">
                    <MessageBarBody>Connect to a Dataverse environment in PPTB to get started.</MessageBarBody>
                </MessageBar>
            ) : (
                <>
                    <div className={(record || statusName !== null) && site ? styles.hidden : styles.lists}>
                        <EnvironmentLanguagesApp state={environment} />
                        {revealed >= 1 && <PortalDetailsApp sites={sites} siteLanguages={content.siteLanguages} />}
                        {revealed >= 2 && (
                            <PortalLanguagesApp
                                environment={environment}
                                sites={sites}
                                site={site}
                                siteLanguages={content.siteLanguages}
                                dataModel={dataModel}
                            />
                        )}
                        {revealed >= 3 && (
                            <SnippetsCard
                                sites={sites}
                                content={content}
                                actions={actions}
                                environment={environment}
                                excel={excel}
                                excelImport={excelImport}
                                onOpenRecord={(mode, returnToName) => {
                                    openRecord(mode.kind === 'edit' ? { kind: 'edit', id: mode.snippet.id } : { kind: 'create' }, returnToName);
                                    window.scrollTo({ top: 0 });
                                }}
                                onOpenStatusRecord={(name) => {
                                    setStatusName(name);
                                    window.scrollTo({ top: 0 });
                                }}
                                focusName={focusName}
                                dataModel={dataModel}
                            />
                        )}
                    </div>
                    {!record && site && statusName !== null && !statusGroup && (
                        <MessageBar intent="warning">
                            <MessageBarBody>This content snippet no longer exists. It may have been deleted or renamed.</MessageBarBody>
                            <MessageBarActions>
                                <Button onClick={() => setStatusName(null)}>Back to the list</Button>
                            </MessageBarActions>
                        </MessageBar>
                    )}
                    {!record && site && statusGroup && (
                        <TranslationStatusApp
                            group={statusGroup}
                            site={site}
                            languages={content.siteLanguages}
                            activeLanguages={activeSiteLanguages}
                            environmentLanguages={environment.languages}
                            snippets={content.snippets}
                            saving={actions.saving}
                            loading={content.status === 'loading'}
                            onCreate={actions.create}
                            onUpdate={actions.update}
                            onRename={actions.rename}
                            onRenamed={setStatusName}
                            onOpenVersion={(snippet) => {
                                openRecord({ kind: 'edit', id: snippet.id }, null);
                                window.scrollTo({ top: 0 });
                            }}
                            onRefresh={() => void content.reload()}
                            onClose={() => setStatusName(null)}
                        />
                    )}
                    {record && site && !recordMode && (
                        <MessageBar intent="warning">
                            <MessageBarBody>This content snippet record no longer exists. It may have been deleted.</MessageBarBody>
                            <MessageBarActions>
                                <Button onClick={() => closeRecord()}>Back to the list</Button>
                            </MessageBarActions>
                        </MessageBar>
                    )}
                    {record && site && recordMode && (
                        <ContentSnippetApp
                            key={recordKey}
                            mode={recordMode}
                            site={site}
                            languages={content.siteLanguages}
                            activeLanguages={content.siteLanguages.filter((language) => language.isActive)}
                            environmentLanguages={environment.languages}
                            snippets={content.snippets}
                            saving={actions.saving}
                            loading={content.status === 'loading'}
                            onCreate={actions.create}
                            onUpdate={actions.update}
                            onDelete={actions.remove}
                            onOpenExisting={(snippet) => openRecord({ kind: 'edit', id: snippet.id }, record.returnToName)}
                            onSaved={(_name, id, close) => {
                                if (close || !id) closeRecord(true);
                                // Save on a new snippet: show the created record.
                                else if (record.target.kind === 'create') openRecord({ kind: 'edit', id }, record.returnToName);
                            }}
                            onNew={() => openRecord({ kind: 'create' }, record.returnToName)}
                            onRefresh={() => {
                                const { target, returnToName } = record;
                                void content.reload().then(() => openRecord(target, returnToName));
                            }}
                            onDeleted={() => closeRecord()}
                            onClose={() => closeRecord()}
                        />
                    )}
                </>
            )}
            <Footer />
        </div>
    );
}
