import { useState } from 'react';
import {
    Button,
    Divider,
    DrawerBody,
    DrawerFooter,
    DrawerHeader,
    DrawerHeaderTitle,
    MessageBar,
    MessageBarBody,
    OverlayDrawer,
    Tab,
    TabList,
} from '@fluentui/react-components';
import {
    ArrowExportLtrFilled,
    ArrowExportLtrRegular,
    ArrowImportFilled,
    ArrowImportRegular,
    bundleIcon,
    DismissRegular,
    TableFilled,
    TableRegular,
} from '@fluentui/react-icons';
import type { ToolConfig } from '../../../../config';
import { useSettingsDraft } from '../../../../hooks';
import { useSettingsPanelStyles } from '../../../../styles';
import { ExportSettingsTab } from './tabs/ExportSettingsTab';
import { ImportSettingsTab } from './tabs/ImportSettingsTab';
import { SchemeSettingsTab } from './tabs/SchemeSettingsTab';

// The tabs use the icons of the matching tasks on the start page (`TaskIcon`): filled while the tab is selected,
// outlined otherwise.
/** The Scheme tab's icon: the Create schema task's table. */
const SchemeIcon = bundleIcon(TableFilled, TableRegular);
/** The Export tab's icon: the Export data task's arrow. */
const ExportIcon = bundleIcon(ArrowExportLtrFilled, ArrowExportLtrRegular);
/** The Import tab's icon: the Import data task's arrow. */
const ImportIcon = bundleIcon(ArrowImportFilled, ArrowImportRegular);

/** The tabs of {@link SettingsPanel}. */
type SettingsTab = 'scheme' | 'export' | 'import';

/** Props for {@link SettingsPanel}. */
export interface SettingsPanelProps {
    /** True while the panel is open. */
    open: boolean;
    /** Closes the panel (the close button, Close, Escape or a click outside). */
    onClose: () => void;
    /** The saved settings (from `useToolSettings`). */
    settings: ToolConfig;
    /** Saves the settings; rejects when saving fails, which the panel shows. */
    onSave: (settings: ToolConfig) => Promise<void>;
}

/**
 * The settings panel, a Fluent UI overlay drawer on the right, opened from the header's Settings button. The settings
 * are grouped in tabs, one component each under `tabs/`: **Scheme** ({@link SchemeSettingsTab}),
 * **Export** ({@link ExportSettingsTab}) and **Import** ({@link ImportSettingsTab}).
 *
 * @remarks
 * The panel edits a draft of the saved settings (`useSettingsDraft`). **Save** is enabled only while the draft differs
 * from them, and stores the whole draft in PPTB's tool settings; a failed save is shown in the panel. Closing the
 * panel discards unsaved changes.
 */
export function SettingsPanel({ open, onClose, settings, onSave }: SettingsPanelProps) {
    const styles = useSettingsPanelStyles();
    const [tab, setTab] = useState<SettingsTab>('scheme');
    const { draft, dirty, saving, saveError, updateGeneral, updateImport, save } = useSettingsDraft({ open, settings, onSave });

    return (
        <OverlayDrawer position="end" size="small" open={open} onOpenChange={(_, data) => !data.open && onClose()}>
            <DrawerHeader>
                <DrawerHeaderTitle action={<Button appearance="subtle" aria-label="Close" icon={<DismissRegular />} onClick={onClose} />}>
                    Settings
                </DrawerHeaderTitle>
            </DrawerHeader>
            <DrawerBody className={styles.body}>
                {saveError && (
                    <MessageBar intent="error">
                        <MessageBarBody>Couldn’t save the settings: {saveError}</MessageBarBody>
                    </MessageBar>
                )}
                <TabList selectedValue={tab} onTabSelect={(_, data) => setTab(data.value as SettingsTab)}>
                    <Tab id="settings-tab-scheme" value="scheme" icon={<SchemeIcon />}>
                        Scheme
                    </Tab>
                    <Tab id="settings-tab-export" value="export" icon={<ExportIcon />}>
                        Export
                    </Tab>
                    <Tab id="settings-tab-import" value="import" icon={<ImportIcon />}>
                        Import
                    </Tab>
                </TabList>
                {tab === 'scheme' && <SchemeSettingsTab tabId="settings-tab-scheme" values={draft.general} onChange={updateGeneral} />}
                {tab === 'export' && <ExportSettingsTab tabId="settings-tab-export" />}
                {tab === 'import' && <ImportSettingsTab tabId="settings-tab-import" values={draft.import} onChange={updateImport} />}
            </DrawerBody>
            <Divider className={styles.divider} />
            <DrawerFooter>
                <Button appearance="primary" disabled={!dirty || saving} onClick={() => void save()}>
                    {saving ? 'Saving…' : 'Save'}
                </Button>
                <Button onClick={onClose}>Close</Button>
            </DrawerFooter>
        </OverlayDrawer>
    );
}
