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
import { bundleIcon, DismissRegular, SettingsFilled, SettingsRegular } from '@fluentui/react-icons';
import type { ToolConfig } from '../../../../config';
import { useSettingsDraft } from '../../../../hooks';
import { useSettingsPanelStyles } from '../../../../styles';
import { GeneralSettingsTab } from './tabs/GeneralSettingsTab';

/** The General tab's icon: filled while the tab is selected, outlined otherwise. */
const GeneralIcon = bundleIcon(SettingsFilled, SettingsRegular);

/** The tabs of {@link SettingsPanel}. */
type SettingsTab = 'general';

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
 * are grouped in tabs, one component each under `tabs/`: **General** ({@link GeneralSettingsTab}).
 *
 * @remarks
 * The panel edits a draft of the saved settings (`useSettingsDraft`). **Save** is enabled only while the draft differs
 * from them, and stores the whole draft in PPTB's tool settings; a failed save is shown in the panel. Closing the
 * panel discards unsaved changes.
 */
export function SettingsPanel({ open, onClose, settings, onSave }: SettingsPanelProps) {
    const styles = useSettingsPanelStyles();
    const [tab, setTab] = useState<SettingsTab>('general');
    const { draft, dirty, saving, saveError, updateGeneral, save } = useSettingsDraft({ open, settings, onSave });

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
                    <Tab id="settings-tab-general" value="general" icon={<GeneralIcon />}>
                        General
                    </Tab>
                </TabList>
                {tab === 'general' && <GeneralSettingsTab tabId="settings-tab-general" values={draft.general} onChange={updateGeneral} />}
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
