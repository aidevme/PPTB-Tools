import { Badge, Button, Caption1, Subtitle2, Tooltip } from '@fluentui/react-components';
import { ArrowSwapRegular, GlobeRegular, PlugDisconnectedRegular, SettingsRegular } from '@fluentui/react-icons';
import { useHeaderStyles } from '../../../styles';
import type { ToolConnections } from '../../../types';

/** Props for {@link Header}. */
export interface HeaderProps {
    /** The tool's connections, shown as badges under the tool's name. */
    connections: ToolConnections;
    /** Opens the settings panel. */
    onOpenSettings: () => void;
}

/**
 * The tool's header: its mark and name on a subtle brand gradient, with the connected environments as badges under
 * the name (each with its URL in a tooltip). With one connection it shows that environment; with two it labels them
 * **Source** (primary) and **Target** (secondary); without one it shows **Not connected**. The Settings button in the
 * top-right corner opens the settings panel.
 */
export function Header({ connections, onOpenSettings }: HeaderProps) {
    const styles = useHeaderStyles();
    const { primary, secondary } = connections;
    return (
        <header className={styles.root}>
            <span className={styles.mark} aria-hidden="true">
                <ArrowSwapRegular />
            </span>
            <div className={styles.titles}>
                <Subtitle2 as="p">Configuration Migration Manager</Subtitle2>
                <Caption1 className={styles.subtitle}>Schema · Export · Import</Caption1>
                <div className={styles.environments} aria-label="Connected environments">
                    {primary ? (
                        <Tooltip content={primary.url} relationship="description" withArrow>
                            <Badge appearance="tint" color="success" shape="rounded" icon={<GlobeRegular />}>
                                {secondary ? `Source: ${primary.name}` : primary.name}
                            </Badge>
                        </Tooltip>
                    ) : (
                        <Badge appearance="tint" color="subtle" shape="rounded" icon={<PlugDisconnectedRegular />}>
                            Not connected
                        </Badge>
                    )}
                    {secondary && (
                        <Tooltip content={secondary.url} relationship="description" withArrow>
                            <Badge appearance="tint" color="warning" shape="rounded" icon={<GlobeRegular />}>
                                Target: {secondary.name}
                            </Badge>
                        </Tooltip>
                    )}
                </div>
            </div>
            <Tooltip content="Settings" relationship="label" withArrow>
                <Button className={styles.settings} appearance="subtle" icon={<SettingsRegular />} onClick={onOpenSettings} />
            </Tooltip>
        </header>
    );
}
