import type { EnvironmentLanguage, EnvironmentLanguageSortColumn, LanguageColumn, SiteLanguage, SortDirection } from '../types';

/** A `languagelocale` row, reduced to the columns the tool uses. */
export interface LanguageLocaleRow {
    localeid: number;
    name: string | null;
    code: string | null;
}

/**
 * Builds the environment language list from the provisioned LCIDs, the base language and the locale names.
 *
 * @param lcids - LCIDs from `RetrieveProvisionedLanguages`.
 * @param baseLcid - `organization.languagecode`, or `null` when it couldn't be loaded.
 * @param locales - `languagelocale` rows for those LCIDs (may be empty).
 * @returns The languages, deduplicated, base language first, then sorted by name (unresolved names last).
 */
export function buildEnvironmentLanguages(
    lcids: readonly number[],
    baseLcid: number | null,
    locales: readonly LanguageLocaleRow[],
): EnvironmentLanguage[] {
    const byLcid = new Map(locales.map((row) => [row.localeid, row]));
    const unique = [...new Set(lcids)];
    const languages = unique.map<EnvironmentLanguage>((lcid) => {
        const locale = byLcid.get(lcid);
        return { lcid, code: locale?.code ?? null, name: locale?.name ?? null, isBase: lcid === baseLcid };
    });
    return languages.sort(compareEnvironmentLanguages);
}

function compareEnvironmentLanguages(a: EnvironmentLanguage, b: EnvironmentLanguage): number {
    if (a.isBase !== b.isBase) return a.isBase ? -1 : 1;
    if (a.name && b.name) return a.name.localeCompare(b.name);
    if (a.name) return -1;
    if (b.name) return 1;
    return a.lcid - b.lcid;
}

/**
 * Parses the `RetrieveProvisionedLanguages` response into LCIDs.
 *
 * @param response - The object `dataverseAPI.execute` resolved with.
 * @returns The LCIDs; an empty array when the response has no recognizable list.
 */
export function parseProvisionedLanguages(response: unknown): number[] {
    if (!response || typeof response !== 'object') return [];
    const raw = (response as Record<string, unknown>).RetrieveProvisionedLanguages;
    if (!Array.isArray(raw)) return [];
    return raw.map((value) => Number(value)).filter((value) => Number.isInteger(value) && value > 0);
}

/**
 * Sorts the environment languages by a table column. Languages whose name or code couldn't be resolved stay last
 * in either direction; ties are broken by LCID.
 *
 * @param languages - The languages, in any order.
 * @param column - The column to sort by.
 * @param direction - The sort direction.
 * @returns A new, sorted array.
 */
export function sortEnvironmentLanguages(
    languages: readonly EnvironmentLanguage[],
    column: EnvironmentLanguageSortColumn,
    direction: SortDirection,
): EnvironmentLanguage[] {
    const sign = direction === 'ascending' ? 1 : -1;
    return [...languages].sort((a, b) => {
        if (column === 'lcid') return sign * (a.lcid - b.lcid);
        const left = a[column];
        const right = b[column];
        if (left === null || right === null) {
            if (left !== right) return left === null ? 1 : -1;
            return a.lcid - b.lcid;
        }
        return sign * left.localeCompare(right, undefined, { sensitivity: 'base' }) || a.lcid - b.lcid;
    });
}

/**
 * Formats a culture code with an upper-case region, as Power Pages shows it: `nl-nl` becomes `nl-NL`.
 *
 * @param code - The code, for example from `languagelocale.code`.
 * @returns The formatted code; codes without a two-letter region are returned unchanged.
 */
export function formatCultureCode(code: string): string {
    return code.replace(/-([a-z]{2})$/i, (_match, region: string) => `-${region.toUpperCase()}`);
}

/**
 * Lists the languages the snippet list shows: every environment language in the environment's order (base language
 * first), matched to the site's active languages by LCID, followed by active site languages the environment doesn't
 * enable. While the environment languages aren't loaded, only the site languages are listed, none flagged.
 *
 * @param environmentLanguages - The environment's enabled languages.
 * @param environmentLoaded - True when `environmentLanguages` loaded successfully.
 * @param siteLanguages - The site's active languages.
 * @param defaultLanguageId - The site's default language id, if any.
 * @returns The language columns.
 */
export function buildLanguageColumns(
    environmentLanguages: readonly EnvironmentLanguage[],
    environmentLoaded: boolean,
    siteLanguages: readonly SiteLanguage[],
    defaultLanguageId: string | null,
): LanguageColumn[] {
    const fromSite = (language: SiteLanguage, state: LanguageColumn['state']): LanguageColumn => ({
        key: `site-${language.id}`,
        code: language.code || language.displayName,
        name: language.displayName,
        lcid: language.lcid,
        siteLanguage: language,
        state,
        isDefault: language.id === defaultLanguageId,
    });
    if (!environmentLoaded) return siteLanguages.map((language) => fromSite(language, 'onSite'));

    const enabled = new Set(environmentLanguages.map((language) => language.lcid));
    const columns = environmentLanguages.map((language): LanguageColumn => {
        const siteLanguage = siteLanguages.find((candidate) => candidate.lcid === language.lcid);
        if (siteLanguage) return { ...fromSite(siteLanguage, 'onSite'), name: language.name ?? siteLanguage.displayName };
        return {
            key: `env-${language.lcid}`,
            code: language.code ? formatCultureCode(language.code) : String(language.lcid),
            name: language.name ?? `LCID ${language.lcid}`,
            lcid: language.lcid,
            siteLanguage: null,
            state: 'notOnSite',
            isDefault: false,
        };
    });
    const notEnabled = siteLanguages.filter((language) => !enabled.has(language.lcid)).map((language) => fromSite(language, 'notEnabled'));
    return [...columns, ...notEnabled];
}

/**
 * The name of a language in another language, for example `zh-CN` in `en-US` is `Chinese (China)`.
 *
 * @param code - The culture code of the language to name.
 * @param inLanguage - The culture code of the language to write the name in.
 * @returns The name, or `null` when either code is empty or unknown.
 */
export function languageNameIn(code: string, inLanguage: string): string | null {
    if (!code || !inLanguage) return null;
    try {
        return new Intl.DisplayNames([inLanguage], { type: 'language', languageDisplay: 'standard', fallback: 'none' }).of(code) ?? null;
    } catch {
        return null;
    }
}

/**
 * Names the site languages in the environment's base language instead of their own (a site language record's
 * display name is written in that language, for example `中文(中国)`). Languages whose code can't be resolved keep
 * their name.
 *
 * @param languages - The site languages.
 * @param baseCode - The culture code of the environment's base language; `null` leaves the names unchanged.
 * @returns The site languages with `displayName` in the base language.
 */
export function withBaseLanguageNames(languages: readonly SiteLanguage[], baseCode: string | null): SiteLanguage[] {
    if (!baseCode) return [...languages];
    return languages.map((language) => {
        const name = languageNameIn(language.code, baseCode);
        return name ? { ...language, displayName: name } : language;
    });
}

/** The flag CDN of Flagpedia (https://flagpedia.net/download/api): `https://flagcdn.com/<country>.svg`. */
export const FLAG_CDN = 'https://flagcdn.com';

/**
 * The country of a culture code, for its flag: the first two-letter region after the language (`zh-Hans-CN` is `cn`).
 *
 * @param cultureCode - A culture code such as `en-US`.
 * @returns The lowercase ISO 3166 country code, or `null` when the code names no country (for example `en`).
 */
export function flagCountryCode(cultureCode: string | null): string | null {
    if (!cultureCode) return null;
    const region = cultureCode
        .split(/[-_]/)
        .slice(1)
        .find((part) => /^[a-z]{2}$/i.test(part));
    return region ? region.toLowerCase() : null;
}

/**
 * The flag image URL of a culture code's country.
 *
 * @param cultureCode - A culture code such as `de-DE`.
 * @returns For example `https://flagcdn.com/de.svg`, or `null` when the code names no country.
 */
export function flagUrl(cultureCode: string | null): string | null {
    const country = flagCountryCode(cultureCode);
    return country ? `${FLAG_CDN}/${country}.svg` : null;
}

/** Label for the "All languages" (language-neutral) version of a snippet. */
export const ALL_LANGUAGES_LABEL = 'All languages';

/**
 * Formats a site language for display, for example `German (de-DE)`.
 *
 * @param language - The site language.
 * @returns The label.
 */
export function siteLanguageLabel(language: SiteLanguage): string {
    return language.code ? `${language.displayName} (${language.code})` : language.displayName;
}

/**
 * Labels an environment language: its name and culture code (region upper-cased), for example `French - France (fr-FR)`; `LCID 1036` when
 * the name couldn't be loaded.
 *
 * @param language - The environment language.
 * @returns The label.
 */
export function environmentLanguageLabel(language: EnvironmentLanguage): string {
    const name = language.name ?? `LCID ${language.lcid}`;
    return language.code ? `${name} (${formatCultureCode(language.code)})` : name;
}

/**
 * Resolves a snippet's language id to a label.
 *
 * @param languages - The site's languages.
 * @param languageId - The snippet's language id; `null` for language neutral.
 * @returns `All languages`, the site language label, or `Unknown language`.
 */
export function languageLabelById(languages: readonly SiteLanguage[], languageId: string | null): string {
    if (languageId === null) return ALL_LANGUAGES_LABEL;
    const language = languages.find((candidate) => candidate.id === languageId);
    return language ? siteLanguageLabel(language) : 'Unknown language';
}
