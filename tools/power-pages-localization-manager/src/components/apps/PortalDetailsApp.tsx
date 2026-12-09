import { useState } from 'react';
import {
    Badge,
    Button,
    Caption1,
    Card,
    CardHeader,
    Field,
    InfoLabel,
    Input,
    type LabelProps,
    MessageBar,
    MessageBarActions,
    MessageBarBody,
    Spinner,
    Subtitle1,
    Tooltip,
} from '@fluentui/react-components';
import { ChevronDownRegular, ChevronUpRegular, GlobeDesktopRegular, GlobeRegular } from '@fluentui/react-icons';
import type { SitesState } from '../../hooks';
import { usePortalDetailsAppStyles, useSectionCardStyles } from '../../styles';
import type { SiteLanguage } from '../../types';
import { DataModelNotice } from '../shared/DataModelNotice';
import { LanguageFlag } from '../shared/LanguageFlag';
import { SiteSelector } from '../shared/SiteSelector';

/** The explanations in the detail fields' info popovers. */
const DETAIL_INFO = {
    defaultLanguage:
        "The site's default language (Default Language on the website record): the language visitors see first, and the one content snippet translations start from.",
    numberOfActiveLanguages: 'The number of active languages the site is set up for (its active website language records).',
    websiteId: 'The id of the website record (mspp_websiteid) in Dataverse.',
    websiteUrl: "The site's address, from its primary domain name (mspp_primarydomainname). The button opens the site in a new window.",
} as const;

/**
 * A `Field` label slot that renders a Fluent UI `InfoLabel`, so the label keeps its id and `htmlFor`.
 *
 * @param text - The label text.
 * @param info - The explanation in the info popover.
 * @returns The value for a `Field`'s `label` prop.
 */
function infoLabel(text: string, info: string) {
    return {
        children: (_: unknown, slotProps: LabelProps) => (
            <InfoLabel {...slotProps} info={info}>
                {text}
            </InfoLabel>
        ),
    };
}

/** Props for {@link PortalDetailsApp}. */
export interface PortalDetailsAppProps {
    /** State from `useSites`: the sites, the selected site and the selection callback. */
    sites: SitesState;
    /** The selected site's languages (from `useSiteContent`), for its default language and language count. */
    siteLanguages: readonly SiteLanguage[];
}

/**
 * The Portal details section: the Site dropdown that chooses what the Portal languages and Content snippets cards
 * show, the selected site's data model (read-only, from its site record; a notice when it's standard), the site
 * list's loading and error states, and a few details of the selected site in read-only
 * fields, each labelled with a Fluent UI `InfoLabel`: its default language (with its flag), active
 * language count, website id and URL (with a button that opens the site). Read-only: nothing is written. The header's
 * chevron collapses the card.
 */
export function PortalDetailsApp({ sites, siteLanguages }: PortalDetailsAppProps) {
    const styles = usePortalDetailsAppStyles();
    const cardStyles = useSectionCardStyles();
    const [expanded, setExpanded] = useState(true);
    const site = sites.selectedSite;
    const defaultLanguage = site?.defaultLanguageId ? siteLanguages.find((language) => language.id === site.defaultLanguageId) : undefined;
    const defaultLanguageLabel = defaultLanguage ? `${defaultLanguage.displayName} (${defaultLanguage.code})` : '';
    const activeCount = siteLanguages.filter((language) => language.isActive).length;

    return (
        <Card className={cardStyles.card}>
            <CardHeader
                image={
                    <span className={styles.headerIcon} aria-hidden="true">
                        <GlobeDesktopRegular />
                    </span>
                }
                header={
                    <div className={styles.titleRow}>
                        <Subtitle1 as="h2">Portal details</Subtitle1>
                        {sites.status === 'loaded' && (
                            <Badge appearance="tint" color="brand" shape="rounded">
                                {sites.sites.length === 1 ? '1 site' : `${sites.sites.length} sites`}
                            </Badge>
                        )}
                    </div>
                }
                description={
                    <Caption1 className={styles.hint}>
                        The Power Pages site to work with, and its data model. Portal languages and Content snippets show the selected site.
                    </Caption1>
                }
                action={
                    <Button
                        appearance="subtle"
                        icon={expanded ? <ChevronUpRegular /> : <ChevronDownRegular />}
                        aria-label={expanded ? 'Collapse portal details' : 'Expand portal details'}
                        aria-expanded={expanded}
                        onClick={() => setExpanded((value) => !value)}
                    />
                }
            />
            {expanded && (
                <div className={styles.body}>
                    <SiteSelector sites={sites.sites} selectedSite={site} onSelect={sites.selectSite} dataModel={site?.dataModel ?? null} />
                    {sites.status === 'loading' ? (
                        <Spinner size="small" label="Loading Power Pages sites…" />
                    ) : sites.status === 'error' ? (
                        <MessageBar intent="error">
                            <MessageBarBody>{sites.error}</MessageBarBody>
                            <MessageBarActions>
                                <Button onClick={sites.reload}>Try again</Button>
                            </MessageBarActions>
                        </MessageBar>
                    ) : sites.status === 'loaded' && sites.sites.length === 0 ? (
                        <MessageBar intent="info">
                            <MessageBarBody>No Power Pages sites on the enhanced data model were found in this environment.</MessageBarBody>
                        </MessageBar>
                    ) : site ? (
                        <>
                            {site.dataModel === 'standard' && <DataModelNotice />}
                            <div className={styles.details} role="group" aria-label={`Details of ${site.name}`}>
                                <Field label={infoLabel('Default language', DETAIL_INFO.defaultLanguage)} className={styles.languageField}>
                                    <Input
                                        appearance="filled-darker"
                                        readOnly
                                        value={defaultLanguageLabel}
                                        placeholder="Not set"
                                        contentBefore={
                                            defaultLanguage ? (
                                                <LanguageFlag code={defaultLanguage.code} size={20} fallbackId={String(defaultLanguage.lcid)} />
                                            ) : undefined
                                        }
                                    />
                                </Field>
                                <Field
                                    label={infoLabel('Number of Active Language(s)', DETAIL_INFO.numberOfActiveLanguages)}
                                    className={styles.countField}
                                >
                                    <Input type="number" appearance="filled-darker" readOnly value={String(activeCount)} />
                                </Field>
                                <Field label={infoLabel('Website ID', DETAIL_INFO.websiteId)} className={styles.idField}>
                                    <Input appearance="filled-darker" readOnly value={site.id} input={{ className: styles.code }} />
                                </Field>
                                <Field label={infoLabel('Website URL', DETAIL_INFO.websiteUrl)} className={styles.urlField}>
                                    <Input
                                        type="url"
                                        appearance="filled-darker"
                                        readOnly
                                        value={site.url ?? ''}
                                        placeholder="Not set"
                                        contentAfter={
                                            site.url ? (
                                                <Tooltip content="Open the site in a new window" relationship="label">
                                                    <Button
                                                        as="a"
                                                        href={site.url}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        size="small"
                                                        appearance="transparent"
                                                        icon={<GlobeRegular />}
                                                    />
                                                </Tooltip>
                                            ) : undefined
                                        }
                                    />
                                </Field>
                            </div>
                        </>
                    ) : null}
                </div>
            )}
        </Card>
    );
}
