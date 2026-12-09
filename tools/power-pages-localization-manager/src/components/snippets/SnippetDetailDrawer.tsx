import {
    Badge,
    Button,
    Caption1,
    Card,
    DrawerBody,
    DrawerHeader,
    DrawerHeaderTitle,
    OverlayDrawer,
    Subtitle2,
    Text,
} from '@fluentui/react-components';
import { DismissRegular, EditRegular, RenameRegular, TranslateRegular } from '@fluentui/react-icons';
import { languageLabelById, languagesWithoutVersion, siteLanguageLabel, typeLabel } from '../../core';
import { useSnippetDetailDrawerStyles } from '../../styles';
import type { ContentSnippet, SiteLanguage, SnippetGroup } from '../../types';
import { formatDate } from '../shared/format';
import { ValueEditor } from '../shared/ValueEditor';

/** Props for {@link SnippetDetailDrawer}. */
export interface SnippetDetailDrawerProps {
    /** The group to show; `null` closes the drawer. */
    group: SnippetGroup | null;
    /** All site languages (active and inactive), for labels and ordering. */
    languages: readonly SiteLanguage[];
    /** The site's active languages, for the translate targets. */
    activeLanguages: readonly SiteLanguage[];
    onClose: () => void;
    /** Opens the edit form for one version (FR-50). */
    onEdit: (snippet: ContentSnippet) => void;
    /** Opens the translate view, optionally with a target language (FR-60). */
    onTranslate: (group: SnippetGroup, languageId?: string) => void;
    /** Opens the rename dialog (FR-51). */
    onRename: (group: SnippetGroup) => void;
}

/** Orders versions: "All languages" first, then by site language order, then unknown languages. */
function orderVersions(versions: readonly ContentSnippet[], languages: readonly SiteLanguage[]): ContentSnippet[] {
    const rank = (snippet: ContentSnippet) => {
        if (snippet.languageId === null) return -1;
        const index = languages.findIndex((language) => language.id === snippet.languageId);
        return index === -1 ? languages.length : index;
    };
    return [...versions].sort((a, b) => rank(a) - rank(b) || Number(b.isActive) - Number(a.isActive));
}

/** Shows every language version of a snippet, with Edit, Translate and Rename actions (FR-38). */
export function SnippetDetailDrawer({ group, languages, activeLanguages, onClose, onEdit, onTranslate, onRename }: SnippetDetailDrawerProps) {
    const styles = useSnippetDetailDrawerStyles();
    const withoutVersion = group ? languagesWithoutVersion(group, activeLanguages) : [];

    return (
        <OverlayDrawer position="end" size="medium" open={group !== null} onOpenChange={(_e, data) => !data.open && onClose()}>
            {group && (
                <>
                    <DrawerHeader>
                        <DrawerHeaderTitle
                            action={<Button appearance="subtle" aria-label="Close" icon={<DismissRegular />} onClick={onClose} />}
                        >
                            <span className={styles.title}>{group.name}</span>
                        </DrawerHeaderTitle>
                        {group.displayName && <Text>{group.displayName}</Text>}
                    </DrawerHeader>
                    <DrawerBody>
                        <div className={styles.actions}>
                            <Button icon={<TranslateRegular />} disabled={!group.hasActive} onClick={() => onTranslate(group)}>
                                Translate
                            </Button>
                            <Button icon={<RenameRegular />} onClick={() => onRename(group)}>
                                Rename
                            </Button>
                        </div>
                        {withoutVersion.length > 0 && (
                            <div className={styles.missingList}>
                                <Caption1>No version yet:</Caption1>
                                {withoutVersion.map((language) => (
                                    <Button
                                        key={language.id}
                                        size="small"
                                        appearance="outline"
                                        disabled={!group.hasActive}
                                        icon={<TranslateRegular />}
                                        onClick={() => onTranslate(group, language.id)}
                                    >
                                        {siteLanguageLabel(language)}
                                    </Button>
                                ))}
                            </div>
                        )}
                        <div className={styles.versions}>
                            {orderVersions(group.versions, languages).map((version) => (
                                <Card key={version.id}>
                                    <div className={styles.versionHeader}>
                                        <Subtitle2>{languageLabelById(languages, version.languageId)}</Subtitle2>
                                        <Badge appearance="tint" color={version.isActive ? 'success' : 'subtle'}>
                                            {version.isActive ? 'Active' : 'Inactive'}
                                        </Badge>
                                        <Badge appearance="outline">{typeLabel(version.type)}</Badge>
                                        <Button size="small" icon={<EditRegular />} onClick={() => onEdit(version)}>
                                            Edit
                                        </Button>
                                    </div>
                                    <Caption1 className={styles.meta}>
                                        {version.displayName ? `Display name: ${version.displayName} · ` : ''}
                                        Modified {formatDate(version.modifiedOn, true) || 'unknown'}
                                    </Caption1>
                                    {version.value ? (
                                        version.type === 'html' ? (
                                            <ValueEditor label="Value" value={version.value} type="html" />
                                        ) : (
                                            <pre className={styles.value}>{version.value}</pre>
                                        )
                                    ) : (
                                        <Text className={styles.empty}>(empty value)</Text>
                                    )}
                                </Card>
                            ))}
                        </div>
                    </DrawerBody>
                </>
            )}
        </OverlayDrawer>
    );
}
