import { Button, Tooltip } from '@fluentui/react-components';
import { BookOpenRegular, BranchForkRegular, InfoRegular, OpenRegular } from '@fluentui/react-icons';
import { version } from '../../../../package.json';
import { useFooterStyles } from '../../../styles';
import { DOCUMENTATION_URL, ICON_URL, REPOSITORY_URL } from '../Layout.const';

/**
 * The band at the bottom of the page, matching the header: the tool's icon, name and version; a reminder that nothing
 * is written to Dataverse before the user confirms an import; and links to the README and the repository, which open
 * in a new window.
 */
export function Footer() {
    const styles = useFooterStyles();
    return (
        <footer className={styles.footer}>
            <div className={styles.identity}>
                <img className={styles.icon} src={ICON_URL} alt="" />
                <span className={styles.identityText}>
                    <span className={styles.toolName}>Configuration Migration Manager</span>
                    <span className={styles.toolMeta}>v{version} · Part of PPTB Tools</span>
                </span>
            </div>

            <span className={styles.reminder}>
                <InfoRegular className={styles.reminderIcon} aria-hidden="true" />
                Nothing is written to Dataverse until you review and confirm an import.
            </span>

            <nav className={styles.links} aria-label="Project links">
                <Tooltip content="The tool's README: features, what it changes and how to develop it. Opens in a new window." relationship="description" withArrow>
                    <Button as="a" href={DOCUMENTATION_URL} target="_blank" rel="noreferrer" appearance="subtle" icon={<BookOpenRegular />}>
                        Documentation <OpenRegular className={styles.externalIcon} aria-label="(opens in a new window)" />
                    </Button>
                </Tooltip>
                <Tooltip content="The tool's source code on GitHub. Opens in a new window." relationship="description" withArrow>
                    <Button as="a" href={REPOSITORY_URL} target="_blank" rel="noreferrer" appearance="subtle" icon={<BranchForkRegular />}>
                        GitHub Repo <OpenRegular className={styles.externalIcon} aria-label="(opens in a new window)" />
                    </Button>
                </Tooltip>
            </nav>
        </footer>
    );
}
