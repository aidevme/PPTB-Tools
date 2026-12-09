import { useState } from 'react';
import { Button, Divider, DrawerBody, DrawerFooter, DrawerHeader, DrawerHeaderTitle, OverlayDrawer, Tab, TabList } from '@fluentui/react-components';
import { bundleIcon, DismissRegular, SettingsFilled, SettingsRegular } from '@fluentui/react-icons';
import { useBooleanSetting } from '../../../../hooks';
import { SETTING_KEYS } from '../../../../services';
import { useSettingsPanelStyles } from '../../../../styles';
import { GeneralSettingsTab, type GeneralSettings } from './tabs/GeneralSettingsTab';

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
}

/**
 * The settings panel, a Fluent UI overlay drawer on the right, opened from the header's Settings button. The settings
 * are grouped in tabs, one component each under `tabs/`: **General** ({@link GeneralSettingsTab}).
 *
 * @remarks
 * Changes are kept in the panel until **Save**, which is enabled only while a value differs from the saved one and
 * stores the changed values in PPTB's tool settings. Closing the panel discards unsaved changes.
 */
export function SettingsPanel({ open, onClose }: SettingsPanelProps) {
    const styles = useSettingsPanelStyles();
    const [tab, setTab] = useState<SettingsTab>('general');
    const [savedOnlySolutionsWithTables, saveOnlySolutionsWithTables] = useBooleanSetting(SETTING_KEYS.onlySolutionsWithTables, false);
    const saved: GeneralSettings = { onlySolutionsWithTables: savedOnlySolutionsWithTables };
    // Unsaved changes; empty when the panel shows the saved values.
    const [changes, setChanges] = useState<Partial<GeneralSettings>>({});
    const values: GeneralSettings = { ...saved, ...changes };
    const changed = values.onlySolutionsWithTables !== saved.onlySolutionsWithTables;

    const save = () => {
        if (values.onlySolutionsWithTables !== saved.onlySolutionsWithTables) saveOnlySolutionsWithTables(values.onlySolutionsWithTables);
        setChanges({});
    };
    const close = () => {
        setChanges({});
        onClose();
    };

    return (
        <OverlayDrawer position="end" size="small" open={open} onOpenChange={(_, data) => !data.open && close()}>
            <DrawerHeader>
                <DrawerHeaderTitle action={<Button appearance="subtle" aria-label="Close" icon={<DismissRegular />} onClick={close} />}>
                    Settings
                </DrawerHeaderTitle>
            </DrawerHeader>
            <DrawerBody className={styles.body}>
                <TabList selectedValue={tab} onTabSelect={(_, data) => setTab(data.value as SettingsTab)}>
                    <Tab id="settings-tab-general" value="general" icon={<GeneralIcon />}>
                        General
                    </Tab>
                </TabList>
                {tab === 'general' && (
                    <GeneralSettingsTab
                        tabId="settings-tab-general"
                        values={values}
                        onChange={(change) => setChanges((current) => ({ ...current, ...change }))}
                    />
                )}
            </DrawerBody>
            <Divider className={styles.divider} />
            <DrawerFooter>
                <Button appearance="primary" disabled={!changed} onClick={save}>
                    Save
                </Button>
                <Button onClick={close}>Close</Button>
            </DrawerFooter>
        </OverlayDrawer>
    );
}
