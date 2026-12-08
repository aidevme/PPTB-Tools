import { Badge, Card, Field, Input, Subtitle1, Tag, mergeClasses } from '@fluentui/react-components';
import { GlobeRegular } from '@fluentui/react-icons';
import { missingLanguages } from '../../../core';
import { useTranslationStatusRecordStyles } from '../../../styles';
import type { ContentSnippet, Site, SiteLanguage, SnippetGroup } from '../../../types';
import { formatDate } from '../../shared/format';
import { SnippetTypeIcon } from '../../shared/SnippetTypeIcon';
import { ContentSnippetTranslations } from '../content-snippet/ContentSnippetTranslations';

/** Props for {@link TranslationStatusRecord}. */
export interface TranslationStatusRecordProps {
    /** Every version of the snippet's name, from `groupSnippets`. */
    group: SnippetGroup;
    /** The selected site, shown in the Website field. */
    site: Site;
    /** The site's active languages: the translation summary and one Translations row each. */
    activeLanguages: readonly SiteLanguage[];
    /** Disables the Translations actions while a write or reload runs. */
    busy: boolean;
    /** Opens one language version on the content snippet record page. */
    onOpen: (snippet: ContentSnippet) => void;
    /** Opens the Translate dialog for a language with no version of its own. */
    onTranslate: (languageId: string) => void;
}

/**
 * The translation status record: one snippet name across every language, laid out like the content snippet form
 * (`ContentSnippetRecord`). A first card shows the snippet read-only (Name, Website, Display Name, Type, the
 * translation summary and the last change); the Translations card below lists every site language with its status and
 * value, opening a version on the content snippet record page or translating into a language without one.
 * Presentational: `TranslationStatusApp` handles the dialogs and navigation.
 */
export function TranslationStatusRecord({ group, site, activeLanguages, busy, onOpen, onTranslate }: TranslationStatusRecordProps) {
    const styles = useTranslationStatusRecordStyles();
    const translated = activeLanguages.filter((language) => group.byLanguage[language.id]?.isActive).length;
    const missing = missingLanguages(group, activeLanguages).length;
    const inactive = group.versions.length - group.versions.filter((version) => version.isActive).length;

    return (
        <div className={styles.root}>
            <Subtitle1 as="h2">Translation status: {group.name}</Subtitle1>
            <Card className={styles.card}>
                <Field className={styles.field} label="Name" orientation="horizontal" hint="Templates reference the snippet by this name; every language version shares it.">
                    <Input appearance="filled-darker" value={group.name} readOnly />
                </Field>
                <Field className={styles.field} label="Website" orientation="horizontal">
                    <div className={styles.readOnlyBox}>
                        <Tag size="small" appearance="brand" icon={<GlobeRegular />}>
                            {site.name}
                        </Tag>
                    </div>
                </Field>
                <Field className={styles.field} label="Display Name" orientation="horizontal">
                    <Input className={styles.narrow} appearance="filled-darker" value={group.displayName ?? ''} placeholder="Not set" readOnly />
                </Field>
                <Field className={styles.field} label="Type" orientation="horizontal">
                    <div className={mergeClasses(styles.readOnlyBox, styles.narrow)}>
                        <SnippetTypeIcon type={group.type} showLabel />
                    </div>
                </Field>
                <Field className={styles.field} label="Translations" orientation="horizontal">
                    <div className={mergeClasses(styles.readOnlyBox, styles.narrow)}>
                        <Badge appearance="tint" color="success">
                            {translated} of {activeLanguages.length} translated
                        </Badge>
                        {missing > 0 && (
                            <Badge appearance="filled" color="danger">
                                {missing} missing
                            </Badge>
                        )}
                        {inactive > 0 && (
                            <Badge appearance="tint" color="subtle">
                                {inactive} inactive
                            </Badge>
                        )}
                        <Badge appearance="outline" color="informative">
                            {group.versions.length} record{group.versions.length === 1 ? '' : 's'}
                        </Badge>
                    </div>
                </Field>
                <Field className={styles.field} label="Modified On" orientation="horizontal" hint="The latest change across the language versions.">
                    <Input className={styles.narrow} appearance="filled-darker" value={formatDate(group.modifiedOn, true)} placeholder="Unknown" readOnly />
                </Field>
            </Card>
            <ContentSnippetTranslations
                group={group}
                currentId=""
                activeLanguages={activeLanguages}
                busy={busy}
                onOpen={onOpen}
                onTranslate={onTranslate}
            />
        </div>
    );
}
