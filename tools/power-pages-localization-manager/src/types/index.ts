/** Content type of a snippet, from `mspp_contentsnippet.mspp_type`. */
export type SnippetType = 'text' | 'html';

/**
 * A Power Pages data model: `enhanced` (the `mspp_*` tables, which the tool supports) or `standard` (the `adx_*`
 * tables, not supported yet).
 */
export type DataModel = 'standard' | 'enhanced';

/**
 * The machine translation service chosen in the settings' Connected Services tab. Only `azure` (Azure AI Translator)
 * is implemented so far.
 */
export type TranslationProvider = 'azure' | 'deepl' | 'google' | 'amazon' | 'custom';

/** A language enabled (provisioned) in the Dataverse environment. */
export interface EnvironmentLanguage {
    /** Locale ID, for example `1033`. */
    lcid: number;
    /** Culture code from `languagelocale.code`, for example `en-US`; `null` when it couldn't be resolved. */
    code: string | null;
    /** Display name from `languagelocale.name`; `null` when it couldn't be resolved. */
    name: string | null;
    /** True for the environment's base language (`organization.languagecode`). */
    isBase: boolean;
}

/** Result of loading the environment languages: the list plus non-fatal warnings. */
export interface EnvironmentLanguagesResult {
    /** The enabled languages, base language first, then by name. */
    languages: EnvironmentLanguage[];
    /** Plain-language warnings for partial failures (names or base language not loaded). */
    warnings: string[];
}

/** A Power Pages site on the enhanced data model (`mspp_website`). */
export interface Site {
    /** `mspp_websiteid`. */
    id: string;
    /** `mspp_name`. */
    name: string;
    /** `mspp_defaultlanguage`: the site's default `mspp_websitelanguage`, if set. */
    defaultLanguageId: string | null;
    /** The site URL, from `mspp_primarydomainname` (see `siteUrl`), or `null` when it isn't set. */
    url: string | null;
    /** The site's data model, from `powerpagesite.datamodelversion` (see `dataModelOf`), or `null` when unknown. */
    dataModel: DataModel | null;
}

/** A language added to a Power Pages site (`mspp_websitelanguage`). */
export interface SiteLanguage {
    /** `mspp_websitelanguageid`. */
    id: string;
    /** `mspp_lcid`. */
    lcid: number;
    /** `mspp_languagecode`, for example `en-US`. */
    code: string;
    /** `mspp_displayname`, falling back to `mspp_name`. */
    displayName: string;
    /** `statecode` is Active. */
    isActive: boolean;
}

/** One `mspp_contentsnippet` record: one language version of a snippet. */
export interface ContentSnippet {
    /** `mspp_contentsnippetid`. */
    id: string;
    /** `mspp_name`: the name templates reference; language versions share it. */
    name: string;
    /** `mspp_display_name`. */
    displayName: string | null;
    /** `mspp_type`. */
    type: SnippetType;
    /** `mspp_value`. */
    value: string;
    /** `mspp_contentsnippetlanguageid`; `null` means the snippet isn't language specific. */
    languageId: string | null;
    /** `statecode` is Active. */
    isActive: boolean;
    /** `mspp_modifiedon` as returned by Dataverse (ISO string), or `null`. */
    modifiedOn: string | null;
    /** `mspp_createdon` as returned by Dataverse (ISO string), or `null`. */
    createdOn: string | null;
}

/**
 * Status of one language cell in the snippet list.
 *
 * - `translated`: an active version exists for the language.
 * - `inactive`: only an inactive version exists.
 * - `fallback`: no version for the language, but an active "All languages" version covers it.
 * - `missing`: nothing covers the language.
 * - `none`: used only for the "All languages" column when there's no language-neutral version.
 */
export type CellStatus = 'translated' | 'inactive' | 'fallback' | 'missing' | 'none';

/** One row of the snippet list: every language version that shares a name. */
export interface SnippetGroup {
    /** The shared `mspp_name`. */
    name: string;
    /** Display name of the representative version. */
    displayName: string | null;
    /** Type of the representative version. */
    type: SnippetType;
    /** The preferred language-neutral version (active first), if any. */
    neutral: ContentSnippet | null;
    /** Preferred version per site language id (active first, then most recently modified). */
    byLanguage: Record<string, ContentSnippet>;
    /** Every record with this name, including inactive and duplicate ones. */
    versions: ContentSnippet[];
    /** Latest `modifiedOn` across the versions. */
    modifiedOn: string | null;
    /** True when at least one version is active. */
    hasActive: boolean;
}

/** The fields the user edits when creating or updating a snippet. */
export interface SnippetDraft {
    name: string;
    displayName: string;
    type: SnippetType;
    value: string;
    /** Target site language id; `null` for "All languages". */
    languageId: string | null;
}

/** The snippet list filters. */
export interface SnippetFilters {
    /** Case-insensitive search in name, display name and values. */
    search: string;
    /** Only rows with at least one `missing` cell. */
    missingOnly: boolean;
    /** Only rows where this site language is `missing`; `null` for any. */
    missingLanguageId: string | null;
    /** Type filter. */
    type: SnippetType | 'all';
    /** Include rows whose versions are all inactive (status view), or inactive records (records view). */
    showInactive: boolean;
    /**
     * Records view only: `any`, `NEUTRAL_LANGUAGE_FILTER` (from core) for the "All languages" records, or a site
     * language id.
     */
    language: string;
}

/** The two layouts of the snippet list. */
export type SnippetListView = 'records' | 'status';

/** Sortable columns of the records view. */
export type SnippetRecordSortColumn = 'name' | 'language' | 'type' | 'value' | 'createdOn';

/** Sortable columns of the snippet list. */
export type SnippetSortColumn = 'name' | 'type' | 'modifiedOn';

/**
 * A language as the snippet list shows it: in the badge row and as a status column. Covers every environment
 * language, whether the site uses it or not, plus site languages the environment doesn't enable.
 */
export interface LanguageColumn {
    /** Stable React key. */
    key: string;
    /** Short label, the culture code (for example `en-US`). */
    code: string;
    /** Full name, for example `English - United States`. */
    name: string;
    /** Locale ID. */
    lcid: number;
    /** The matching active site language; `null` when the site doesn't use the language. */
    siteLanguage: SiteLanguage | null;
    /**
     * `onSite`: the site uses it and the environment enables it. `notOnSite`: enabled in the environment but not
     * added to the site. `notEnabled`: a site language the environment doesn't enable.
     */
    state: 'onSite' | 'notOnSite' | 'notEnabled';
    /** True for the site's default language. */
    isDefault: boolean;
}

/** Sortable columns of the environment languages table. */
export type EnvironmentLanguageSortColumn = 'name' | 'code' | 'lcid';

/** Direction of a table sort, matching Fluent UI's `sortDirection`. */
export type SortDirection = 'ascending' | 'descending';

/** One changed field, for the before/after confirmation. */
export interface FieldChange {
    field: 'name' | 'displayName' | 'type' | 'value';
    label: string;
    before: string;
    after: string;
}

/** Outcome of a write operation, with a plain-language error when it failed. */
export type WriteResult = { ok: true; id?: string } | { ok: false; error: string };
