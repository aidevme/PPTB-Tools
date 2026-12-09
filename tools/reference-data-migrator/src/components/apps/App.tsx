import { useState } from 'react';
import { MessageBar, MessageBarBody, MessageBarTitle, Spinner } from '@fluentui/react-components';
import { useBooleanSetting, useConnections, useToolSettings } from '../../hooks';
import { isHostAvailable, SETTING_KEYS } from '../../services';
import { useAppStyles } from '../../styles';
import type { PickedPackage } from '../../services';
import type { MigrationSchema, TaskId } from '../../types';
import { Footer } from '../layout/footer/Footer';
import { Header } from '../layout/header/Header';
import { SettingsPanel } from '../layout/panels/settingspanel/SettingsPanel';
import { StartPage } from '../start/StartPage';
import { CreateSchemaApp } from './CreateSchemaApp';
import { ExportDataApp } from './ExportDataApp';
import { ImportDataApp } from './ImportDataApp';

/**
 * The tool's main page: the header with the connected environments, then the start page or the open task, and the
 * footer at the bottom. Opening a task replaces the start page; **Back** returns to it. The header's Settings button
 * opens the settings panel.
 */
export function App() {
    const styles = useAppStyles();
    const connections = useConnections();
    const [task, setTask] = useState<TaskId | null>(null);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const { toolSettings, saveToolSettings } = useToolSettings();
    // A schema handed from Create schema to Export data; cleared when a task is opened from the start page.
    const [exportSchema, setExportSchema] = useState<MigrationSchema | null>(null);
    // A data package handed from Export data to Import data.
    const [importPackage, setImportPackage] = useState<PickedPackage | null>(null);
    const openTask = (next: TaskId | null) => {
        setExportSchema(null);
        setImportPackage(null);
        setTask(next);
    };
    const [howItWorksDismissed, setHowItWorksDismissed] = useBooleanSetting(SETTING_KEYS.howItWorksDismissed, false);
    const tool = { primary: connections.primary, secondary: connections.secondary };

    return (
        <div className={styles.root}>
            <Header connections={tool} onRefresh={connections.refresh} onOpenSettings={() => setSettingsOpen(true)} />
            <main className={styles.content}>
                {connections.isLoading ? (
                    <Spinner label="Connecting…" />
                ) : (
                    <>
                        {!isHostAvailable() && (
                            <MessageBar intent="warning">
                                <MessageBarBody>
                                    <MessageBarTitle>Running outside Power Platform ToolBox</MessageBarTitle>
                                    The PPTB APIs aren&apos;t available in a regular browser tab. Load the tool in PPTB to connect to an environment.
                                </MessageBarBody>
                            </MessageBar>
                        )}
                        {task === 'createSchema' ? (
                            <CreateSchemaApp
                                connections={tool}
                                settings={toolSettings}
                                onBack={() => openTask(null)}
                                onExport={(schema) => {
                                    setExportSchema(schema);
                                    setTask('exportData');
                                }}
                            />
                        ) : task === 'exportData' ? (
                            <ExportDataApp
                                connections={tool}
                                onBack={() => openTask(null)}
                                initialSchema={exportSchema}
                                onImport={(pkg) => {
                                    setImportPackage(pkg);
                                    setTask('importData');
                                }}
                            />
                        ) : task === 'importData' ? (
                            <ImportDataApp
                                connections={tool}
                                onBack={() => openTask(null)}
                                initialPackage={importPackage}
                                defaultUserMode={toolSettings.import.userMode}
                            />
                        ) : (
                            <StartPage
                                connections={tool}
                                showHowItWorks={!howItWorksDismissed}
                                onDismissHowItWorks={() => setHowItWorksDismissed(true)}
                                onSelectTask={openTask}
                            />
                        )}
                    </>
                )}
            </main>
            <Footer />
            <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} settings={toolSettings} onSave={saveToolSettings} />
        </div>
    );
}
