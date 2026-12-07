import { Button, Caption1, Text, Title2, Tooltip, mergeClasses } from '@fluentui/react-components';
import { ArrowClockwiseRegular, SettingsRegular } from '@fluentui/react-icons';
import { useHeaderStyles } from '../../../styles';
import { ICON_URL } from '../Layout.const';

/** Props for {@link Header}. */
export interface HeaderProps {
    /** The active PPTB connection, or `null`. */
    connection: ToolBoxAPI.Connection | null;
    /** Disables Refresh while something is loading (FR-08). */
    busy: boolean;
    /** Reloads languages, sites and snippets (FR-05). */
    onRefresh: () => void;
    /** Opens the settings panel. */
    onOpenSettings: () => void;
}

/**
 * The tool's banner: icon, title and tagline on a soft brand gradient, the connected environment as a status pill
 * (green dot when connected; the full URL in its tooltip), and in the top-right corner the icon-only Refresh and
 * Settings buttons; Settings opens the settings panel.
 */
export function Header({ connection, busy, onRefresh, onOpenSettings }: HeaderProps) {
    const styles = useHeaderStyles();
    const host = connection ? hostOf(connection.url) : null;
    return (
        <header className={styles.root}>
            <div className={styles.brand}>
                <div className={styles.iconTile}>
                    <img className={styles.icon} src={ICON_URL} alt="" />
                </div>
                <div className={styles.titles}>
                    <Title2 as="h1" className={styles.title}>
                        Power Pages Localization Manager
                    </Title2>
                    <Caption1 className={styles.tagline}>Environment languages, site languages and content snippet translations</Caption1>
                    <Tooltip
                        content={connection ? `Connected to ${connection.name}: ${connection.url}` : 'Connect to a Dataverse environment in PPTB.'}
                        relationship="description"
                        withArrow
                    >
                        <div
                            className={styles.pill}
                            tabIndex={0}
                            aria-label={connection ? `Environment: ${connection.name} (${host})` : 'Not connected'}
                        >
                            <span
                                className={mergeClasses(styles.dot, connection ? styles.dotConnected : styles.dotDisconnected)}
                                aria-hidden="true"
                            />
                            {connection ? (
                                <>
                                    <Text weight="semibold" size={200} className={styles.envName}>
                                        {connection.name}
                                    </Text>
                                    <span className={styles.separator} aria-hidden="true" />
                                    <Text size={200} className={styles.host}>
                                        {host}
                                    </Text>
                                </>
                            ) : (
                                <Text size={200}>Not connected</Text>
                            )}
                        </div>
                    </Tooltip>
                </div>
            </div>
            <div className={styles.actions}>
                <Tooltip content="Refresh: reload languages, sites and content snippets" relationship="label" withArrow>
                    <Button appearance="subtle" icon={<ArrowClockwiseRegular />} disabledFocusable={!connection || busy} onClick={onRefresh} />
                </Tooltip>
                <Tooltip content="Settings" relationship="label" withArrow>
                    <Button appearance="subtle" icon={<SettingsRegular />} onClick={onOpenSettings} />
                </Tooltip>
            </div>
        </header>
    );
}

function hostOf(url: string): string {
    try {
        return new URL(url).host;
    } catch {
        return url;
    }
}
