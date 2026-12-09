import { useState } from 'react';
import { Badge, Button, Caption1, Subtitle2, Tooltip } from '@fluentui/react-components';
import { ArrowClockwiseRegular, ArrowSwapRegular, GlobeRegular, PlugDisconnectedRegular, SettingsRegular } from '@fluentui/react-icons';
import { useHeaderStyles } from '../../../styles';
import type { ToolConnections } from '../../../types';

/** Props for {@link Header}. */
export interface HeaderProps {
    /** The tool's connections, shown as badges under the tool's name. */
    connections: ToolConnections;
    /** Reads the connections again; the Refresh button is disabled until it settles. */
    onRefresh: () => Promise<void>;
    /** Opens the settings panel. */
    onOpenSettings: () => void;
}

/**
 * The tool's header: its mark and name on a subtle brand gradient, with the connected environments as badges under
 * the name (each with its URL in a tooltip). With one connection it shows that environment; with two it labels them
 * **Source** (primary) and **Target** (secondary); without one it shows **Not connected**. In the top-right corner,
 * **Refresh** reads the connections again and **Settings** opens the settings panel; both are icon buttons with their
 * name in a tooltip.
 */
export function Header({ connections, onRefresh, onOpenSettings }: HeaderProps) {
    const styles = useHeaderStyles();
    const [refreshing, setRefreshing] = useState(false);
    const refresh = () => {
        setRefreshing(true);
        void onRefresh().finally(() => setRefreshing(false));
    };
    const { primary, secondary } = connections;
    return (
        <header className={styles.root}>
            <span className={styles.mark} aria-hidden="true">
                <ArrowSwapRegular />
            </span>
            <div className={styles.titles}>
                <Subtitle2 as="p">Reference Data Migrator</Subtitle2>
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
            <div className={styles.actions}>
                <Tooltip content="Refresh" relationship="label" withArrow>
                    <Button appearance="subtle" icon={<ArrowClockwiseRegular />} disabled={refreshing} onClick={refresh} />
                </Tooltip>
                <Tooltip content="Settings" relationship="label" withArrow>
                    <Button appearance="subtle" icon={<SettingsRegular />} onClick={onOpenSettings} />
                </Tooltip>
            </div>
        </header>
    );
}
