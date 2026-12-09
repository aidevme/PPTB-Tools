import { useMemo, useState } from 'react';
import {
    Badge,
    Button,
    Caption1,
    Card,
    CardHeader,
    InfoLabel,
    MessageBar,
    MessageBarBody,
    MessageBarTitle,
    Subtitle1,
    Text,
    Tooltip,
    mergeClasses,
} from '@fluentui/react-components';
import { AddRegular, ChevronDownRegular, ChevronUpRegular, GlobeRegular, StarFilled, WarningRegular } from '@fluentui/react-icons';
import { buildLanguageColumns } from '../../core';
import type { EnvironmentLanguagesState, SitesState } from '../../hooks';
import { usePortalLanguagesAppStyles, useSectionCardStyles } from '../../styles';
import type { DataModel, Site, SiteLanguage } from '../../types';
import { LanguageFlag } from '../shared/LanguageFlag';

/** Shown on every Add control while adding languages isn't implemented. */
const NOT_AVAILABLE = 'Adding languages to a site isn’t available yet.';

/** Props for {@link PortalLanguagesApp}. */
export interface PortalLanguagesAppProps {
    /** State from `useEnvironmentLanguages`: the languages a site can use. */
    environment: EnvironmentLanguagesState;
    /** State from `useSites`: its status explains an empty card. The site is selected in the Portal details card. */
    sites: SitesState;
    /** The selected site, or `null`. */
    site: Site | null;
    /** The selected site's languages (from `useSiteContent`). */
    siteLanguages: readonly SiteLanguage[];
    /** The selected site's data model (shown in the Portal details card). Languages are shown only for `enhanced`. */
    dataModel: DataModel;
}

/**
 * Placeholder for adding languages to a Power Pages site (portal). The active languages of the site selected in the
 * Portal details card (the default marked; languages the environment doesn't enable flagged) and the enabled environment languages the site
 * doesn't use yet; the header's chevron collapses the card. Adding isn't implemented: the Add buttons are disabled
 * and nothing is written.
 */
export function PortalLanguagesApp({ environment, sites, site, siteLanguages, dataModel }: PortalLanguagesAppProps) {
    const styles = usePortalLanguagesAppStyles();
    const cardStyles = useSectionCardStyles();
    const [expanded, setExpanded] = useState(true);
    const activeLanguages = useMemo(() => siteLanguages.filter((language) => language.isActive), [siteLanguages]);
    const columns = useMemo(
        () => buildLanguageColumns(environment.languages, environment.status === 'loaded', activeLanguages, site?.defaultLanguageId ?? null),
        [environment.languages, environment.status, activeLanguages, site?.defaultLanguageId],
    );
    const onSite = columns.filter((column) => column.state !== 'notOnSite');
    const available = columns.filter((column) => column.state === 'notOnSite');

    return (
        <Card className={cardStyles.card}>
            <CardHeader
                image={
                    <span className={styles.headerIcon} aria-hidden="true">
                        <GlobeRegular />
                    </span>
                }
                header={
                    <div className={styles.titleRow}>
                        <Subtitle1 as="h2">Portal languages</Subtitle1>
                        {site && dataModel === 'enhanced' && (
                            <Badge appearance="tint" color="brand" shape="rounded">
                                {onSite.length === 1 ? '1 on site' : `${onSite.length} on site`}
                            </Badge>
                        )}
                        <Badge appearance="outline" color="informative" shape="rounded">
                            Preview
                        </Badge>
                    </div>
                }
                description={
                    <Caption1 className={styles.hint}>
                        {site && dataModel === 'enhanced'
                            ? `The languages of '${site.name}', and the environment languages you could add to it.`
                            : 'The languages of the selected site.'}
                    </Caption1>
                }
                action={
                    <Button
                        appearance="subtle"
                        icon={expanded ? <ChevronUpRegular /> : <ChevronDownRegular />}
                        aria-label={expanded ? 'Collapse portal languages' : 'Expand portal languages'}
                        aria-expanded={expanded}
                        onClick={() => setExpanded((value) => !value)}
                    />
                }
            />

            {expanded && (
                <>
                    {dataModel === 'standard' ? (
                        <Text className={styles.hint}>The selected site uses the standard data model, which isn&apos;t supported yet.</Text>
                    ) : !site ? (
                        <Text className={styles.hint}>
                            {sites.status === 'loading'
                                ? 'Loading Power Pages sites…'
                                : sites.sites.length === 0 && sites.status === 'loaded'
                                  ? 'No Power Pages sites on the enhanced data model were found in this environment.'
                                  : 'Select a site in Portal details to see its languages.'}
                        </Text>
                    ) : (
                        <div className={styles.body}>
                            <section className={styles.group} aria-label="Languages on the site">
                                <InfoLabel
                                    weight="semibold"
                                    info="The languages the site is set up for (its website language records). The default language is marked; a language the environment doesn't enable is flagged."
                                >
                                    On the site
                                </InfoLabel>
                                {onSite.length === 0 ? (
                                    <Caption1 className={styles.hint}>This site has no active languages.</Caption1>
                                ) : (
                                    <div className={styles.candidates}>
                                        {onSite.map((column) => (
                                            <Tooltip
                                                key={column.key}
                                                content={
                                                    column.state === 'notEnabled'
                                                        ? `${column.name}: a site language that isn't enabled in this environment.`
                                                        : `${column.name} (LCID ${column.lcid})${column.isDefault ? ': the site’s default language.' : '.'}`
                                                }
                                                relationship="description"
                                                withArrow
                                            >
                                                <div
                                                    className={mergeClasses(
                                                        styles.candidate,
                                                        styles.onSite,
                                                        column.isDefault && styles.onSiteDefault,
                                                    )}
                                                    tabIndex={0}
                                                >
                                                    <LanguageFlag code={column.code} size={28} />
                                                    <div className={styles.candidateText}>
                                                        <Text>{column.name}</Text>
                                                        <Caption1 className={styles.code}>{column.code}</Caption1>
                                                    </div>
                                                    {column.isDefault ? (
                                                        <Badge appearance="filled" color="brand" shape="rounded" icon={<StarFilled />}>
                                                            Default
                                                        </Badge>
                                                    ) : column.state === 'notEnabled' ? (
                                                        <Badge appearance="tint" color="warning" shape="rounded" icon={<WarningRegular />}>
                                                            Not enabled
                                                        </Badge>
                                                    ) : null}
                                                </div>
                                            </Tooltip>
                                        ))}
                                    </div>
                                )}
                            </section>

                            <section className={styles.group} aria-label="Environment languages the site doesn't use">
                                <InfoLabel
                                    weight="semibold"
                                    info="Languages enabled in this environment that the site doesn't use yet. To offer a language that isn't listed, an administrator enables it in the Power Platform admin center first."
                                >
                                    Available to add
                                </InfoLabel>
                                {environment.status !== 'loaded' ? (
                                    <Caption1 className={styles.hint}>Loading the environment languages…</Caption1>
                                ) : available.length === 0 ? (
                                    <Caption1 className={styles.hint}>The site already uses every language enabled in the environment.</Caption1>
                                ) : (
                                    <div className={styles.candidates}>
                                        {available.map((column) => (
                                            <div key={column.key} className={styles.candidate}>
                                                <LanguageFlag code={column.code} size={28} />
                                                <div className={styles.candidateText}>
                                                    <Text>{column.name}</Text>
                                                    <Caption1 className={styles.code}>{column.code}</Caption1>
                                                </div>
                                                <Tooltip content={NOT_AVAILABLE} relationship="description" withArrow>
                                                    <Button
                                                        size="small"
                                                        appearance="subtle"
                                                        icon={<AddRegular />}
                                                        disabledFocusable
                                                        aria-label={`Add ${column.name}`}
                                                    >
                                                        Add
                                                    </Button>
                                                </Tooltip>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </section>

                            <MessageBar intent="info">
                                <MessageBarBody>
                                    <MessageBarTitle>Coming soon</MessageBarTitle>
                                    Adding a language to a site isn&apos;t implemented yet. For now, use the Power Pages Management app: Websites,
                                    open the site, then New Website Language under Supported Languages. The language must be enabled in the
                                    environment first.
                                </MessageBarBody>
                            </MessageBar>
                        </div>
                    )}
                </>
            )}
        </Card>
    );
}
