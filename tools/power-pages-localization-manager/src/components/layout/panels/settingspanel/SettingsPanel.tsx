import { useState } from 'react';
import {
    Button,
    DrawerBody,
    DrawerFooter,
    DrawerHeader,
    DrawerHeaderTitle,
    OverlayDrawer,
    Spinner,
    Tab,
    TabList,
    Tooltip,
} from '@fluentui/react-components';
import { bundleIcon, DismissRegular, PlugConnectedFilled, PlugConnectedRegular, SettingsFilled, SettingsRegular } from '@fluentui/react-icons';
import type { ToolConfig } from '../../../../config';
import { isHttpsUrl } from '../../../../core';
import { useSettingsDraft } from '../../../../hooks';
import { useSettingsPanelStyles } from '../../../../styles';
import { ConnectedServicesTab } from './tabs/ConnectedServicesTab';
import { GeneralTab } from './tabs/GeneralTab';

// Tab icons: outlined, filled on the selected tab.
const GeneralIcon = bundleIcon(SettingsFilled, SettingsRegular);
const ConnectedServicesIcon = bundleIcon(PlugConnectedFilled, PlugConnectedRegular);

/** The tabs of the settings panel. */
type SettingsTab = 'general' | 'connectedServices';

/** Props for {@link SettingsPanel}. */
export interface SettingsPanelProps {
    /** True while the panel is open. */
    open: boolean;
    /** Closes the panel (the close button, Close, Escape or a click outside). */
    onClose: () => void;
    /** The saved settings (from `useToolSettings`). */
    settings: ToolConfig;
    /** False until the stored settings have been read; the tabs show a spinner until then. */
    loaded: boolean;
    /** Saves the settings; rejects when saving fails. */
    onSave: (settings: ToolConfig) => Promise<void>;
}

/**
 * The settings panel, a Fluent UI overlay drawer opened from the header's Settings button, with two tabs (each with
 * an icon and a tooltip): General (`GeneralTab`) and Connected Services (`ConnectedServicesTab`). The selected tab is
 * kept while the panel is closed. The panel edits a draft of the saved settings (`useSettingsDraft`): a Save button
 * appears in the footer when a setting was changed, saves the whole draft as one value in PPTB's tool settings and
 * reports the outcome in a notification; closing without saving drops the changes.
 */
export function SettingsPanel({ open, onClose, settings, loaded, onSave }: SettingsPanelProps) {
    const styles = useSettingsPanelStyles();
    const [tab, setTab] = useState<SettingsTab>('general');
    const { draft, dirty, saving, updateConnectedServices, save } = useSettingsDraft({ open, settings, onSave });
    const canSave = dirty && !saving && isHttpsUrl(draft.connectedServices.azure.endpoint);
    return (
        <OverlayDrawer position="end" size="small" open={open} onOpenChange={(_e, data) => !data.open && onClose()}>
            <DrawerHeader>
                <DrawerHeaderTitle action={<Button appearance="subtle" aria-label="Close" icon={<DismissRegular />} onClick={onClose} />}>
                    Settings
                </DrawerHeaderTitle>
            </DrawerHeader>
            <DrawerBody className={styles.body}>
                <TabList selectedValue={tab} onTabSelect={(_e, data) => setTab(data.value as SettingsTab)} aria-label="Settings sections">
                    <Tooltip content="The tool's general settings" relationship="description" withArrow>
                        <Tab value="general" icon={<GeneralIcon />}>
                            General
                        </Tab>
                    </Tooltip>
                    <Tooltip content="External services the tool connects to, such as machine translation" relationship="description" withArrow>
                        <Tab value="connectedServices" icon={<ConnectedServicesIcon />}>
                            Connected Services
                        </Tab>
                    </Tooltip>
                </TabList>
                {!loaded && <Spinner size="small" label="Loading settings…" />}
                {loaded && tab === 'general' && (
                    <div className={styles.panel} role="tabpanel" aria-label="General">
                        <GeneralTab />
                    </div>
                )}
                {loaded && tab === 'connectedServices' && (
                    <div className={styles.panel} role="tabpanel" aria-label="Connected Services">
                        <ConnectedServicesTab values={draft.connectedServices} onChange={updateConnectedServices} />
                    </div>
                )}
            </DrawerBody>
            <DrawerFooter>
                {dirty && (
                    <Button
                        appearance="primary"
                        disabled={!canSave}
                        icon={saving ? <Spinner size="tiny" /> : undefined}
                        onClick={() => void save()}
                    >
                        Save
                    </Button>
                )}
                <Button appearance={dirty ? 'secondary' : 'primary'} disabled={saving} onClick={onClose}>
                    Close
                </Button>
            </DrawerFooter>
        </OverlayDrawer>
    );
}
