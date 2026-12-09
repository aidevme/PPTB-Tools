import { describe, expect, it } from 'vitest';
import {
    environmentLanguageLabel,
    buildEnvironmentLanguages,
    buildLanguageColumns,
    formatCultureCode,
    ConflictError,
    defaultTranslationSource,
    diffSnippet,
    filterGroups,
    filterRecords,
    NEUTRAL_LANGUAGE_FILTER,
    recordLanguageLabel,
    sortRecords,
    findDuplicate,
    getErrorStatus,
    groupSnippets,
    languageLabelById,
    languageStatus,
    mapSnippetRow,
    missingLanguages,
    nameExists,
    neutralStatus,
    nextLinkToQuery,
    paginate,
    parseProvisionedLanguages,
    sortEnvironmentLanguages,
    sortGroups,
    summarize,
    toFriendlyMessage,
    translationQueue,
    validateDraft,
    DEFAULT_SNIPPET_FILTERS,
    languageNameIn,
    flagCountryCode,
    flagUrl,
    withBaseLanguageNames,
} from '../src/core';
import type { ContentSnippet, SiteLanguage } from '../src/types';

const EN = 'aaaaaaaa-0000-0000-0000-000000000001';
const DE = 'aaaaaaaa-0000-0000-0000-000000000002';
const HU = 'aaaaaaaa-0000-0000-0000-000000000003';
const languages: SiteLanguage[] = [
    { id: EN, lcid: 1033, code: 'en-US', displayName: 'English', isActive: true },
    { id: DE, lcid: 1031, code: 'de-DE', displayName: 'German', isActive: true },
    { id: HU, lcid: 1038, code: 'hu-HU', displayName: 'Hungarian', isActive: true },
];

let counter = 0;
function snippet(partial: Partial<ContentSnippet>): ContentSnippet {
    counter += 1;
    return {
        id: `id-${counter}`,
        name: 'Footer/Copyright',
        displayName: null,
        type: 'text',
        value: 'value',
        languageId: null,
        isActive: true,
        modifiedOn: '2026-11-01T10:00:00Z',
        createdOn: null,
        ...partial,
    };
}

describe('environment languages', () => {
    it('puts the base language first and sorts the rest by name', () => {
        const result = buildEnvironmentLanguages([1038, 1031, 1033, 1031], 1033, [
            { localeid: 1033, name: 'English (United States)', code: 'en-US' },
            { localeid: 1031, name: 'German (Germany)', code: 'de-DE' },
            { localeid: 1038, name: 'Hungarian (Hungary)', code: 'hu-HU' },
        ]);
        expect(result.map((language) => language.lcid)).toEqual([1033, 1031, 1038]);
        expect(result[0].isBase).toBe(true);
        expect(result.filter((language) => language.isBase)).toHaveLength(1);
    });

    it('keeps languages whose name could not be resolved, after the named ones', () => {
        const result = buildEnvironmentLanguages([9999, 1031], null, [{ localeid: 1031, name: 'German (Germany)', code: 'de-DE' }]);
        expect(result.map((language) => [language.lcid, language.name])).toEqual([
            [1031, 'German (Germany)'],
            [9999, null],
        ]);
    });

    it('sorts by a column, keeping unresolved names and codes last in both directions', () => {
        const input = [
            { lcid: 1033, name: 'English - United States', code: 'en-us', isBase: true },
            { lcid: 9999, name: null, code: null, isBase: false },
            { lcid: 2052, name: 'Chinese (Simplified) - China', code: 'zh-cn', isBase: false },
            { lcid: 1043, name: 'Dutch - Netherlands', code: 'nl-nl', isBase: false },
        ];
        const lcids = (column: 'name' | 'code' | 'lcid', direction: 'ascending' | 'descending') =>
            sortEnvironmentLanguages(input, column, direction).map((language) => language.lcid);
        expect(lcids('name', 'ascending')).toEqual([2052, 1043, 1033, 9999]);
        expect(lcids('name', 'descending')).toEqual([1033, 1043, 2052, 9999]);
        expect(lcids('code', 'descending')).toEqual([2052, 1043, 1033, 9999]);
        expect(lcids('lcid', 'ascending')).toEqual([1033, 1043, 2052, 9999]);
        expect(lcids('lcid', 'descending')).toEqual([9999, 2052, 1043, 1033]);
        expect(input[0].lcid).toBe(1033);
    });

    it('lists every environment language as a column, then site languages the environment does not enable', () => {
        const environment = [
            { lcid: 1033, name: 'English - United States', code: 'en-us', isBase: true },
            { lcid: 1043, name: 'Dutch - Netherlands', code: 'nl-nl', isBase: false },
        ];
        const columns = buildLanguageColumns(environment, true, [languages[0], languages[2]], EN);
        expect(columns.map((column) => [column.code, column.state, column.isDefault])).toEqual([
            ['en-US', 'onSite', true],
            ['nl-NL', 'notOnSite', false],
            ['hu-HU', 'notEnabled', false],
        ]);
        expect(columns[0].name).toBe('English - United States');
        expect(columns[1].siteLanguage).toBeNull();
        expect(buildLanguageColumns([], false, languages, null).map((column) => column.state)).toEqual(['onSite', 'onSite', 'onSite']);
    });

    it('formats culture codes with an upper-case region', () => {
        expect(formatCultureCode('nl-nl')).toBe('nl-NL');
        expect(formatCultureCode('zh-hans')).toBe('zh-hans');
        expect(formatCultureCode('en')).toBe('en');
    });

    it('parses the RetrieveProvisionedLanguages response defensively', () => {
        expect(parseProvisionedLanguages({ RetrieveProvisionedLanguages: [1033, '1031', 'x', -1] })).toEqual([1033, 1031]);
        expect(parseProvisionedLanguages({})).toEqual([]);
        expect(parseProvisionedLanguages(null)).toEqual([]);
    });
});

describe('snippet mapping and grouping', () => {
    it('maps a Web API row', () => {
        const mapped = mapSnippetRow({
            mspp_contentsnippetid: 'abc',
            mspp_name: 'Header/Title',
            mspp_display_name: '',
            mspp_type: 756150001,
            mspp_value: '<b>Hi</b>',
            _mspp_contentsnippetlanguageid_value: DE.toUpperCase(),
            statecode: 1,
            mspp_modifiedon: '2026-12-01T00:00:00Z',
            mspp_createdon: '2026-10-01T00:00:00Z',
        });
        expect(mapped).toEqual({
            id: 'abc',
            name: 'Header/Title',
            displayName: null,
            type: 'html',
            value: '<b>Hi</b>',
            languageId: DE,
            isActive: false,
            modifiedOn: '2026-12-01T00:00:00Z',
            createdOn: '2026-10-01T00:00:00Z',
        });
    });

    it('groups versions by name and works out each language status', () => {
        const groups = groupSnippets(
            [
                snippet({ languageId: EN, value: 'Copyright' }),
                snippet({ languageId: DE, isActive: false }),
                snippet({ name: 'Home/Title', languageId: null }),
            ],
            EN,
        );
        expect(groups.map((group) => group.name)).toEqual(['Footer/Copyright', 'Home/Title']);
        const [footer, home] = groups;
        expect(languageStatus(footer, EN)).toBe('translated');
        expect(languageStatus(footer, DE)).toBe('inactive');
        expect(languageStatus(footer, HU)).toBe('missing');
        expect(neutralStatus(footer)).toBe('none');
        expect(languageStatus(home, HU)).toBe('fallback');
        expect(neutralStatus(home)).toBe('translated');
        expect(missingLanguages(footer, languages).map((language) => language.id)).toEqual([HU]);
        expect(missingLanguages(home, languages)).toEqual([]);
    });

    it('prefers the active, most recent version when a language has duplicates', () => {
        const [group] = groupSnippets([
            snippet({ languageId: EN, value: 'old', modifiedOn: '2026-01-01T00:00:00Z' }),
            snippet({ languageId: EN, value: 'new', modifiedOn: '2026-06-01T00:00:00Z' }),
            snippet({ languageId: EN, value: 'inactive', isActive: false, modifiedOn: '2026-12-01T00:00:00Z' }),
        ]);
        expect(group.byLanguage[EN].value).toBe('new');
        expect(group.versions).toHaveLength(3);
        expect(group.modifiedOn).toBe('2026-12-01T00:00:00Z');
    });
});

describe('filters, sorting and summary', () => {
    const groups = groupSnippets([
        snippet({ name: 'A', languageId: EN, value: 'Search the site', type: 'text', modifiedOn: '2026-03-01T00:00:00Z' }),
        snippet({ name: 'A', languageId: DE }),
        snippet({ name: 'A', languageId: HU }),
        snippet({ name: 'B', languageId: EN, type: 'html', modifiedOn: '2026-05-01T00:00:00Z' }),
        snippet({ name: 'C', languageId: EN, isActive: false }),
    ]);

    it('hides all-inactive rows unless asked', () => {
        expect(filterGroups(groups, DEFAULT_SNIPPET_FILTERS, languages).map((group) => group.name)).toEqual(['A', 'B']);
        expect(filterGroups(groups, { ...DEFAULT_SNIPPET_FILTERS, showInactive: true }, languages)).toHaveLength(3);
    });

    it('filters by missing translations, language, type and search text', () => {
        const names = (filters: Partial<typeof DEFAULT_SNIPPET_FILTERS>) =>
            filterGroups(groups, { ...DEFAULT_SNIPPET_FILTERS, ...filters }, languages).map((group) => group.name);
        expect(names({ missingOnly: true })).toEqual(['B']);
        expect(names({ missingLanguageId: DE })).toEqual(['B']);
        expect(names({ type: 'html' })).toEqual(['B']);
        expect(names({ search: 'search THE' })).toEqual(['A']);
    });

    it('sorts by modified date with the name as tie-breaker', () => {
        // A and C share the latest date (2026-11-01, the default), so the name breaks the tie.
        expect(sortGroups(groups, 'modifiedOn', 'descending').map((group) => group.name)).toEqual(['C', 'A', 'B']);
        expect(sortGroups(groups, 'modifiedOn', 'ascending').map((group) => group.name)).toEqual(['B', 'A', 'C']);
        expect(sortGroups(groups, 'name', 'descending').map((group) => group.name)).toEqual(['C', 'B', 'A']);
    });

    it('counts missing translations per language', () => {
        const summary = summarize(
            groups.filter((group) => group.hasActive),
            languages,
        );
        expect(summary).toEqual({ names: 2, records: 4, missingByLanguage: { [EN]: 0, [DE]: 1, [HU]: 1 } });
    });
});

describe('create and update helpers', () => {
    const records = [snippet({ name: 'X', languageId: EN }), snippet({ name: 'Y', languageId: null })];

    it('detects duplicates per name and language', () => {
        expect(findDuplicate(records, ' X ', EN)).toBeDefined();
        expect(findDuplicate(records, 'X', DE)).toBeUndefined();
        expect(findDuplicate(records, 'X', EN, records[0].id)).toBeUndefined();
        expect(findDuplicate(records, 'Y', null)).toBeDefined();
        expect(nameExists(records, 'X')).toBe(true);
        expect(nameExists(records, 'x')).toBe(false);
    });

    it('validates the column limits', () => {
        expect(validateDraft({ name: ' ', displayName: '', type: 'text', value: '', languageId: null }).name).toBeDefined();
        expect(validateDraft({ name: 'a'.repeat(101), displayName: '', type: 'text', value: '', languageId: null }).name).toBeDefined();
        expect(validateDraft({ name: 'ok', displayName: 'b'.repeat(251), type: 'text', value: '', languageId: null }).displayName).toBeDefined();
        expect(validateDraft({ name: 'ok', displayName: '', type: 'text', value: 'v', languageId: null })).toEqual({});
    });

    it('lists only the changed fields', () => {
        const original = snippet({ name: 'X', displayName: null, type: 'text', value: 'a' });
        expect(diffSnippet(original, { name: 'X', displayName: '', type: 'text', value: 'a' })).toEqual([]);
        expect(diffSnippet(original, { name: 'X', displayName: 'Label', type: 'html', value: 'b' }).map((change) => change.field)).toEqual([
            'displayName',
            'type',
            'value',
        ]);
    });
});

describe('translation helpers', () => {
    const groups = groupSnippets(
        [
            snippet({ name: 'A', languageId: null, value: 'neutral' }),
            snippet({ name: 'A', languageId: EN, value: 'english' }),
            snippet({ name: 'B', languageId: EN }),
            snippet({ name: 'C', languageId: EN }),
            snippet({ name: 'C', languageId: DE }),
            snippet({ name: 'D', languageId: EN, isActive: false }),
        ],
        EN,
    );

    it('prefers the default language version as source, then the neutral one', () => {
        expect(defaultTranslationSource(groups[0], EN)?.value).toBe('english');
        expect(defaultTranslationSource(groups[0], DE)?.value).toBe('neutral');
        expect(defaultTranslationSource(groups[3], EN)).toBeUndefined();
    });

    it('queues the following groups without a target version, wrapping around', () => {
        expect(translationQueue(groups, DE, 'B').map((group) => group.name)).toEqual(['A']);
        expect(translationQueue(groups, DE, 'A').map((group) => group.name)).toEqual(['B']);
        expect(translationQueue(groups, HU, 'B').map((group) => group.name)).toEqual(['C', 'A']);
    });

    it('labels languages', () => {
        expect(languageLabelById(languages, null)).toBe('All languages');
        expect(languageLabelById(languages, DE)).toBe('German (de-DE)');
        expect(languageLabelById(languages, 'other')).toBe('Unknown language');
    });
});

describe('errors and OData helpers', () => {
    it('maps status codes to plain-language messages', () => {
        expect(getErrorStatus({ status: 403 })).toBe(403);
        expect(getErrorStatus(new Error('Request failed with status 429'))).toBe(429);
        expect(toFriendlyMessage({ status: 401 })).toMatch(/Reconnect/);
        expect(toFriendlyMessage({ status: 403 }, 'write')).toMatch(/permission to change/);
        expect(toFriendlyMessage({ statusCode: 503 })).toMatch(/didn't respond/);
        expect(toFriendlyMessage(new ConflictError())).toMatch(/changed by someone else/);
    });

    it('converts a next link into a relative query', () => {
        expect(nextLinkToQuery('https://org.crm4.dynamics.com/api/data/v9.2/mspp_contentsnippets?$select=a&$skiptoken=x')).toBe(
            'mspp_contentsnippets?$select=a&$skiptoken=x',
        );
        expect(nextLinkToQuery('https://example.com/other')).toBeNull();
    });
});

describe('paging', () => {
    const items = Array.from({ length: 23 }, (_, index) => index + 1);

    it('cuts a page and reports its position', () => {
        const page = paginate(items, 1, 10);
        expect(page.items).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
        expect([page.pageIndex, page.pageCount, page.start, page.end, page.total]).toEqual([1, 3, 11, 20, 23]);
        expect(paginate(items, 2, 10).items).toEqual([21, 22, 23]);
    });

    it('clamps a page index past the end and handles an empty list', () => {
        expect(paginate(items, 9, 10).pageIndex).toBe(2);
        expect(paginate(items, -1, 10).pageIndex).toBe(0);
        const empty = paginate([], 3, 25);
        expect([empty.items.length, empty.pageIndex, empty.pageCount, empty.start, empty.end]).toEqual([0, 0, 1, 0, 0]);
    });
});

describe('records view', () => {
    const records = [
        snippet({ id: 'r1', name: 'B/Name', languageId: EN, value: 'beta' }),
        snippet({ id: 'r2', name: 'A/Name', languageId: DE, value: 'alpha', type: 'html' }),
        snippet({ id: 'r3', name: 'A/Name', languageId: null, value: 'gamma' }),
        snippet({ id: 'r4', name: 'C/Name', languageId: EN, value: 'delta', isActive: false }),
    ];
    const ids = (list: ContentSnippet[]) => list.map((record) => record.id);

    it('filters records by language, type, search and the inactive switch', () => {
        expect(ids(filterRecords(records, DEFAULT_SNIPPET_FILTERS))).toEqual(['r1', 'r2', 'r3']);
        expect(ids(filterRecords(records, { ...DEFAULT_SNIPPET_FILTERS, showInactive: true }))).toEqual(['r1', 'r2', 'r3', 'r4']);
        expect(ids(filterRecords(records, { ...DEFAULT_SNIPPET_FILTERS, language: EN }))).toEqual(['r1']);
        expect(ids(filterRecords(records, { ...DEFAULT_SNIPPET_FILTERS, language: NEUTRAL_LANGUAGE_FILTER }))).toEqual(['r3']);
        expect(ids(filterRecords(records, { ...DEFAULT_SNIPPET_FILTERS, type: 'html' }))).toEqual(['r2']);
        expect(ids(filterRecords(records, { ...DEFAULT_SNIPPET_FILTERS, search: 'GAM' }))).toEqual(['r3']);
    });

    it('sorts records by a column, then by name and language', () => {
        expect(ids(sortRecords(records, 'name', 'ascending', languages))).toEqual(['r3', 'r2', 'r1', 'r4']);
        expect(ids(sortRecords(records, 'value', 'descending', languages))).toEqual(['r3', 'r4', 'r1', 'r2']);
        expect(ids(sortRecords(records, 'language', 'ascending', languages))).toEqual(['r3', 'r1', 'r4', 'r2']);
    });

    it('labels a record language with the site language display name', () => {
        expect(recordLanguageLabel(languages, EN)).toBe('English');
        expect(recordLanguageLabel(languages, null)).toBe('All languages');
        expect(recordLanguageLabel(languages, 'nope')).toBe('Unknown language');
    });
});

describe('base language names', () => {
    it('names languages in the base language', () => {
        expect(languageNameIn('zh-CN', 'en-US')).toBe('Chinese (China)');
        expect(languageNameIn('en-US', 'en-US')).toBe('English (United States)');
        expect(languageNameIn('de-DE', 'de-DE')).toBe('Deutsch (Deutschland)');
        expect(languageNameIn('', 'en-US')).toBeNull();
        expect(languageNameIn('zh-CN', '')).toBeNull();
    });

    it('replaces site language names and keeps the ones it cannot resolve', () => {
        const site: SiteLanguage[] = [
            { id: 'a', lcid: 2052, code: 'zh-CN', displayName: '中文(中国)', isActive: true },
            { id: 'b', lcid: 0, code: '', displayName: 'Custom', isActive: true },
        ];
        expect(withBaseLanguageNames(site, 'en-US').map((language) => language.displayName)).toEqual(['Chinese (China)', 'Custom']);
        expect(withBaseLanguageNames(site, null).map((language) => language.displayName)).toEqual(['中文(中国)', 'Custom']);
    });
});

describe('language flags', () => {
    it('finds the country of a culture code', () => {
        expect(flagCountryCode('en-US')).toBe('us');
        expect(flagCountryCode('zh-Hans-CN')).toBe('cn');
        expect(flagCountryCode('nl_NL')).toBe('nl');
        expect(flagCountryCode('en')).toBeNull();
        expect(flagCountryCode(null)).toBeNull();
    });

    it('builds the flag URL', () => {
        expect(flagUrl('de-DE')).toBe('https://flagcdn.com/de.svg');
        expect(flagUrl('fr')).toBeNull();
    });
});

describe('environmentLanguageLabel', () => {
    it('shows the name and culture code, or the LCID when the name is missing', () => {
        expect(environmentLanguageLabel({ lcid: 1036, code: 'fr-FR', name: 'French - France', isBase: false })).toBe('French - France (fr-FR)');
        expect(environmentLanguageLabel({ lcid: 1036, code: null, name: null, isBase: false })).toBe('LCID 1036');
        expect(environmentLanguageLabel({ lcid: 1043, code: 'nl-nl', name: 'Dutch - Netherlands', isBase: false })).toBe(
            'Dutch - Netherlands (nl-NL)',
        );
    });
});
