import { Button, Checkbox, Dropdown, Option, SearchBox } from '@fluentui/react-components';
import { DismissRegular } from '@fluentui/react-icons';
import { ALL_LANGUAGES_LABEL, DEFAULT_SNIPPET_FILTERS, NEUTRAL_LANGUAGE_FILTER, siteLanguageLabel } from '../../core';
import { useSnippetToolbarStyles } from '../../styles';
import { SnippetTypeIcon } from '../shared/SnippetTypeIcon';
import type { SiteLanguage, SnippetFilters, SnippetListView, SnippetType } from '../../types';

/** Props for {@link SnippetToolbar}. */
export interface SnippetToolbarProps {
    filters: SnippetFilters;
    /** The list layout: Records shows the language filter, Translation status the missing-translation filters. */
    view: SnippetListView;
    /** The site's active languages, for the language filters. */
    languages: readonly SiteLanguage[];
    onChange: (filters: SnippetFilters) => void;
}

const ANY = '__any__';

/**
 * Search and filters above the snippet list (FR-34, FR-35). The Records view filters by language; the Translation
 * status view by missing translations. Both filter by type, with the Text and HTML file type icons in the Type
 * dropdown's options and selected value. The commands (New, Delete, Refresh, ...) are in `ContentSnippetToolbar`.
 */
export function SnippetToolbar({ filters, view, languages, onChange }: SnippetToolbarProps) {
    const styles = useSnippetToolbarStyles();
    const missingLanguage = languages.find((language) => language.id === filters.missingLanguageId);
    const filterLanguage = languages.find((language) => language.id === filters.language);
    const languageText =
        filters.language === 'any'
            ? 'Language: any'
            : filters.language === NEUTRAL_LANGUAGE_FILTER
              ? `Language: ${ALL_LANGUAGES_LABEL}`
              : `Language: ${filterLanguage ? filterLanguage.code || filterLanguage.displayName : 'unknown'}`;
    // Field by field, so the key order of the filters object doesn't matter; blank search text doesn't count.
    const isFiltered = (Object.keys(DEFAULT_SNIPPET_FILTERS) as (keyof SnippetFilters)[]).some((key) =>
        key === 'search' ? filters.search.trim() !== '' : filters[key] !== DEFAULT_SNIPPET_FILTERS[key],
    );
    const typeText = filters.type === 'all' ? 'All types' : filters.type === 'html' ? 'HTML' : 'Text';

    return (
        <div className={styles.root} role="toolbar" aria-label="Snippet filters">
            <SearchBox
                className={styles.search}
                placeholder="Search name, display name or value"
                aria-label="Search snippets"
                value={filters.search}
                // The clear (×) button only when there's text to clear.
                dismiss={filters.search ? undefined : null}
                onChange={(_e, data) => onChange({ ...filters, search: data.value })}
            />
            {view === 'status' ? (
                <>
                    <Checkbox
                        label="Missing translations only"
                        checked={filters.missingOnly}
                        onChange={(_e, data) => onChange({ ...filters, missingOnly: data.checked === true })}
                    />
                    <Dropdown
                        className={styles.dropdown}
                        aria-label="Missing in language"
                        value={missingLanguage ? `Missing: ${missingLanguage.code || missingLanguage.displayName}` : 'Missing in: any language'}
                        selectedOptions={[filters.missingLanguageId ?? ANY]}
                        onOptionSelect={(_e, data) =>
                            onChange({ ...filters, missingLanguageId: data.optionValue === ANY ? null : (data.optionValue ?? null) })
                        }
                    >
                        <Option value={ANY}>Missing in: any language</Option>
                        {languages.map((language) => (
                            <Option key={language.id} value={language.id} text={siteLanguageLabel(language)}>
                                {siteLanguageLabel(language)}
                            </Option>
                        ))}
                    </Dropdown>
                </>
            ) : (
                <Dropdown
                    className={styles.dropdown}
                    aria-label="Language"
                    value={languageText}
                    selectedOptions={[filters.language]}
                    onOptionSelect={(_e, data) => onChange({ ...filters, language: data.optionValue ?? 'any' })}
                >
                    <Option value="any">Language: any</Option>
                    <Option value={NEUTRAL_LANGUAGE_FILTER}>{ALL_LANGUAGES_LABEL}</Option>
                    {languages.map((language) => (
                        <Option key={language.id} value={language.id} text={siteLanguageLabel(language)}>
                            {siteLanguageLabel(language)}
                        </Option>
                    ))}
                </Dropdown>
            )}
            <Dropdown
                className={styles.dropdown}
                aria-label="Type"
                value={typeText}
                button={filters.type === 'all' ? undefined : { children: <SnippetTypeIcon type={filters.type} showLabel /> }}
                selectedOptions={[filters.type]}
                onOptionSelect={(_e, data) => onChange({ ...filters, type: (data.optionValue ?? 'all') as SnippetType | 'all' })}
            >
                <Option value="all">All types</Option>
                <Option value="text" text="Text">
                    <SnippetTypeIcon type="text" showLabel />
                </Option>
                <Option value="html" text="HTML">
                    <SnippetTypeIcon type="html" showLabel />
                </Option>
            </Dropdown>
            <Checkbox
                label="Show inactive"
                checked={filters.showInactive}
                onChange={(_e, data) => onChange({ ...filters, showInactive: data.checked === true })}
            />
            {isFiltered && (
                <Button appearance="subtle" icon={<DismissRegular />} onClick={() => onChange(DEFAULT_SNIPPET_FILTERS)}>
                    Clear filters
                </Button>
            )}
        </div>
    );
}
