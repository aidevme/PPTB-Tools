import type { ReactNode } from 'react';
import {
    Badge,
    Button,
    Caption1,
    Card,
    CardHeader,
    Subtitle2,
    Table,
    TableBody,
    TableCell,
    TableHeader,
    TableHeaderCell,
    TableRow,
    mergeClasses,
} from '@fluentui/react-components';
import { GlobeRegular, OpenRegular, TranslateRegular } from '@fluentui/react-icons';
import { ALL_LANGUAGES_LABEL, languageStatus, neutralStatus, siteLanguageLabel } from '../../../core';
import { useContentSnippetTranslationsStyles } from '../../../styles';
import type { CellStatus, ContentSnippet, SiteLanguage, SnippetGroup } from '../../../types';
import { LanguageFlag } from '../../shared/LanguageFlag';
import { StatusBadge } from '../../shared/StatusBadge';
import { TruncatedText } from '../../shared/TruncatedText';

/** Props for {@link ContentSnippetTranslations}. */
export interface ContentSnippetTranslationsProps {
    /** Every version of the open snippet's name, from `groupSnippets`. */
    group: SnippetGroup;
    /** The id of the record open on the page; its row is marked "This record". An empty string marks none (the translation status page). */
    currentId: string;
    /** The site's active languages: one row each. */
    activeLanguages: readonly SiteLanguage[];
    /** Disables the actions while a write or reload runs. */
    busy: boolean;
    /** Opens another version of the snippet on the record page. */
    onOpen: (snippet: ContentSnippet) => void;
    /** Opens the Translate dialog for a language with no version of its own. */
    onTranslate: (languageId: string) => void;
}

/** One row of the section: a language (or All languages), its status and version. */
interface TranslationRow {
    key: string;
    label: string;
    media: ReactNode;
    status: CellStatus;
    version: ContentSnippet | null;
    /** The language to translate into, for rows without a version of their own. */
    translateTo: string | null;
}

/**
 * The Translations section of the content snippet record page: every active site language (and the "All languages"
 * version, when there is one) with its translation status and value. A row with a version opens it on the record
 * page; a row without one offers Translate, which opens the Translate dialog for that language. Presentational:
 * `ContentSnippetApp` handles opening, unsaved changes and the Translate dialog, which confirms every write.
 */
export function ContentSnippetTranslations({ group, currentId, activeLanguages, busy, onOpen, onTranslate }: ContentSnippetTranslationsProps) {
    const styles = useContentSnippetTranslationsStyles();
    const rows: TranslationRow[] = [];
    if (group.neutral) {
        rows.push({
            key: 'neutral',
            label: ALL_LANGUAGES_LABEL,
            media: <GlobeRegular className={styles.globe} aria-hidden="true" />,
            status: neutralStatus(group),
            version: group.neutral,
            translateTo: null,
        });
    }
    for (const language of activeLanguages) {
        const version = group.byLanguage[language.id] ?? null;
        rows.push({
            key: language.id,
            label: siteLanguageLabel(language),
            media: <LanguageFlag code={language.code} size={20} fallbackId={String(language.lcid)} />,
            status: languageStatus(group, language.id),
            version,
            translateTo: version ? null : language.id,
        });
    }
    const translated = activeLanguages.filter((language) => group.byLanguage[language.id]?.isActive).length;

    return (
        <Card className={styles.card}>
            <CardHeader
                image={
                    <span className={styles.headerIcon} aria-hidden="true">
                        <TranslateRegular />
                    </span>
                }
                header={
                    <div className={styles.titleRow}>
                        <Subtitle2 as="h3">Translations</Subtitle2>
                        <Badge appearance="tint" color="brand" shape="rounded">
                            {translated} of {activeLanguages.length} languages
                        </Badge>
                    </div>
                }
                description={<Caption1 className={styles.hint}>Every language version of &apos;{group.name}&apos; on this site.</Caption1>}
            />
            <div className={styles.wrapper}>
                <Table size="small" aria-label={`Translations of ${group.name}`} className={styles.table}>
                    <TableHeader>
                        <TableRow>
                            <TableHeaderCell className={mergeClasses(styles.languageColumn, styles.headerCell)}>Language</TableHeaderCell>
                            <TableHeaderCell className={mergeClasses(styles.statusColumn, styles.headerCell)}>Status</TableHeaderCell>
                            <TableHeaderCell className={styles.headerCell}>Value</TableHeaderCell>
                            <TableHeaderCell className={mergeClasses(styles.actionColumn, styles.headerCell)}>
                                <span className={styles.visuallyHidden}>Action</span>
                            </TableHeaderCell>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {rows.map((row) => {
                            const isCurrent = row.version?.id === currentId;
                            return (
                                <TableRow key={row.key} className={isCurrent ? styles.currentRow : undefined}>
                                    <TableCell>
                                        <span className={styles.language}>
                                            {row.media}
                                            <span className={styles.ellipsis}>{row.label}</span>
                                        </span>
                                    </TableCell>
                                    <TableCell>
                                        <StatusBadge status={row.status} />
                                    </TableCell>
                                    <TableCell>
                                        {row.version ? (
                                            row.version.value ? (
                                                <TruncatedText text={row.version.value} />
                                            ) : (
                                                <Caption1 className={styles.hint}>(empty)</Caption1>
                                            )
                                        ) : (
                                            <Caption1 className={styles.hint}>
                                                {row.status === 'fallback' ? `Uses the "${ALL_LANGUAGES_LABEL}" version` : 'No version'}
                                            </Caption1>
                                        )}
                                    </TableCell>
                                    <TableCell className={styles.actionCell}>
                                        {isCurrent ? (
                                            <Badge appearance="outline" color="brand" shape="rounded">
                                                This record
                                            </Badge>
                                        ) : row.version ? (
                                            <Button
                                                size="small"
                                                appearance="subtle"
                                                icon={<OpenRegular />}
                                                disabled={busy}
                                                aria-label={`Open the ${row.label} version`}
                                                onClick={() => row.version && onOpen(row.version)}
                                            >
                                                Open
                                            </Button>
                                        ) : row.translateTo ? (
                                            <Button
                                                size="small"
                                                appearance="subtle"
                                                icon={<TranslateRegular />}
                                                disabled={busy}
                                                aria-label={`Translate into ${row.label}`}
                                                onClick={() => row.translateTo && onTranslate(row.translateTo)}
                                            >
                                                Translate
                                            </Button>
                                        ) : null}
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>
            </div>
        </Card>
    );
}
