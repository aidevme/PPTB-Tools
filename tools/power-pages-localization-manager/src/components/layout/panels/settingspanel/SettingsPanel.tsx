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
import { isHttpsUrl } from '../../../../core';
import { useConnectedServicesSettings } from '../../../../hooks';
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
}

/**
 * The settings panel, a Fluent UI overlay drawer opened from the header's Settings button, with two tabs (each with
 * an icon and a tooltip): General (`GeneralTab`) and Connected Services (`ConnectedServicesTab`). The selected tab is
 * kept while the panel is closed. A Save button appears in the footer when a setting was changed; closing without
 * saving drops the changes (the saved values are loaded again the next time the panel opens).
 */
export function SettingsPanel({ open, onClose }: SettingsPanelProps) {
    const styles = useSettingsPanelStyles();
    const [tab, setTab] = useState<SettingsTab>('general');
    const connectedServices = useConnectedServicesSettings(open);
    const canSave = connectedServices.dirty && !connectedServices.saving && isHttpsUrl(connectedServices.draft?.azure.endpoint ?? '');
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
                {tab === 'general' && (
                    <div className={styles.panel} role="tabpanel" aria-label="General">
                        <GeneralTab />
                    </div>
                )}
                {tab === 'connectedServices' && (
                    <div className={styles.panel} role="tabpanel" aria-label="Connected Services">
                        <ConnectedServicesTab values={connectedServices.draft} onChange={connectedServices.setDraft} />
                    </div>
                )}
            </DrawerBody>
            <DrawerFooter>
                {connectedServices.dirty && (
                    <Button
                        appearance="primary"
                        disabled={!canSave}
                        icon={connectedServices.saving ? <Spinner size="tiny" /> : undefined}
                        onClick={() => void connectedServices.save()}
                    >
                        Save
                    </Button>
                )}
                <Button appearance={connectedServices.dirty ? 'secondary' : 'primary'} disabled={connectedServices.saving} onClick={onClose}>
                    Close
                </Button>
            </DrawerFooter>
        </OverlayDrawer>
    );
}
