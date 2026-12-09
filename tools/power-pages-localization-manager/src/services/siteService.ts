import { isGuid } from '../core/odata';
import { dataModelOf, siteUrl } from '../core/sites';
import type { Site, SiteLanguage } from '../types';
import { queryAll } from './dataverse';

/**
 * Loads the data model version of every site (`powerpagesite.datamodelversion`), keyed by `powerpagesiteid` (the same
 * id as `mspp_websiteid`). A failed query gives an empty map, so the sites still load and their data model shows as
 * unknown.
 *
 * @returns The `datamodelversion` values by lowercase site id.
 */
async function loadDataModelVersions(): Promise<Map<string, unknown>> {
    try {
        const rows = await queryAll('powerpagesites?$select=powerpagesiteid,datamodelversion');
        return new Map(rows.map((row) => [String(row.powerpagesiteid ?? '').toLowerCase(), row.datamodelversion]));
    } catch {
        return new Map();
    }
}

/**
 * Loads the Power Pages sites on the enhanced data model (`mspp_website`), each with its data model from
 * `powerpagesite`.
 *
 * @returns The sites, sorted by name.
 */
export async function loadSites(): Promise<Site[]> {
    const [rows, versions] = await Promise.all([
        queryAll('mspp_websites?$select=mspp_websiteid,mspp_name,mspp_primarydomainname,_mspp_defaultlanguage_value'),
        loadDataModelVersions(),
    ]);
    return rows
        .map<Site>((row) => ({
            id: String(row.mspp_websiteid ?? '').toLowerCase(),
            name: String(row.mspp_name ?? '(no name)'),
            defaultLanguageId: typeof row._mspp_defaultlanguage_value === 'string' ? row._mspp_defaultlanguage_value.toLowerCase() : null,
            url: siteUrl(typeof row.mspp_primarydomainname === 'string' ? row.mspp_primarydomainname : null),
            dataModel: dataModelOf(versions.get(String(row.mspp_websiteid ?? '').toLowerCase()) as string | number | null | undefined),
        }))
        .filter((site) => site.id)
        .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Loads the languages of a site (`mspp_websitelanguage`).
 *
 * @param siteId - The `mspp_websiteid`.
 * @returns The site languages, active first, then by display name.
 */
export async function loadSiteLanguages(siteId: string): Promise<SiteLanguage[]> {
    if (!isGuid(siteId)) throw new Error(`Invalid site id: ${siteId}`);
    const rows = await queryAll(
        'mspp_websitelanguages?$select=mspp_websitelanguageid,mspp_name,mspp_displayname,mspp_languagecode,mspp_lcid,statecode' +
            `&$filter=_mspp_websiteid_value eq ${siteId}`,
    );
    return rows
        .map<SiteLanguage>((row) => ({
            id: String(row.mspp_websitelanguageid ?? '').toLowerCase(),
            lcid: Number(row.mspp_lcid ?? 0),
            code: typeof row.mspp_languagecode === 'string' ? row.mspp_languagecode : '',
            displayName: String(row.mspp_displayname || row.mspp_name || row.mspp_languagecode || 'Unnamed language'),
            isActive: Number(row.statecode ?? 0) === 0,
        }))
        .filter((language) => language.id)
        .sort((a, b) => (a.isActive === b.isActive ? a.displayName.localeCompare(b.displayName) : a.isActive ? -1 : 1));
}
