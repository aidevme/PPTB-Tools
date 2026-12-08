import { Button, DrawerBody, DrawerFooter, DrawerHeader, DrawerHeaderTitle, OverlayDrawer } from '@fluentui/react-components';
import { DismissRegular } from '@fluentui/react-icons';
import { useSettingsPanelStyles } from '../../../../styles';

/** Props for {@link SettingsPanel}. */
export interface SettingsPanelProps {
    /** True while the panel is open. */
    open: boolean;
    /** Closes the panel (the close button, Close, Escape or a click outside). */
    onClose: () => void;
}

/**
 * The settings panel, a Fluent UI overlay drawer on the right, opened from the header's Settings button. It has no
 * settings yet.
 */
export function SettingsPanel({ open, onClose }: SettingsPanelProps) {
    const styles = useSettingsPanelStyles();
    return (
        <OverlayDrawer position="end" size="small" open={open} onOpenChange={(_, data) => !data.open && onClose()}>
            <DrawerHeader>
                <DrawerHeaderTitle action={<Button appearance="subtle" aria-label="Close" icon={<DismissRegular />} onClick={onClose} />}>
                    Settings
                </DrawerHeaderTitle>
            </DrawerHeader>
            <DrawerBody className={styles.body} />
            <DrawerFooter>
                <Button appearance="primary" onClick={onClose}>
                    Close
                </Button>
            </DrawerFooter>
        </OverlayDrawer>
    );
}
