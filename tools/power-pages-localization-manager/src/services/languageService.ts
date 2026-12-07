import { buildEnvironmentLanguages, parseProvisionedLanguages, type LanguageLocaleRow } from '../core/languages';
import type { EnvironmentLanguagesResult } from '../types';
import { queryAll } from './dataverse';

/**
 * Loads the languages enabled in the connected environment.
 *
 * @remarks
 * Calls `RetrieveProvisionedLanguages` and reads `organization.languagecode` in parallel, then reads the names
 * from `languagelocale`. Only the first call is required: if the base language or the names can't be read, the
 * list is still returned, with a warning.
 *
 * @returns The languages and any warnings.
 * @throws When `RetrieveProvisionedLanguages` fails.
 */
export async function loadEnvironmentLanguages(): Promise<EnvironmentLanguagesResult> {
    const warnings: string[] = [];
    const [provisioned, organization] = await Promise.allSettled([
        window.dataverseAPI.execute({ operationName: 'RetrieveProvisionedLanguages', operationType: 'function' }),
        window.dataverseAPI.queryData('organizations?$select=name,languagecode'),
    ]);
    if (provisioned.status === 'rejected') throw provisioned.reason;
    const lcids = parseProvisionedLanguages(provisioned.value);

    let baseLcid: number | null = null;
    if (organization.status === 'fulfilled') {
        const code = Number(organization.value.value?.[0]?.languagecode);
        baseLcid = Number.isInteger(code) && code > 0 ? code : null;
    } else {
        console.error('Error reading organization.languagecode:', organization.reason);
        warnings.push("The base language couldn't be loaded.");
    }

    let locales: LanguageLocaleRow[] = [];
    if (lcids.length > 0) {
        try {
            const values = lcids.map((lcid) => `'${lcid}'`).join(',');
            const rows = await queryAll(
                `languagelocale?$select=localeid,name,code&$filter=Microsoft.Dynamics.CRM.In(PropertyName='localeid',PropertyValues=[${values}])`,
            );
            locales = rows.map((row) => ({
                localeid: Number(row.localeid),
                name: typeof row.name === 'string' ? row.name : null,
                code: typeof row.code === 'string' ? row.code : null,
            }));
        } catch (error) {
            console.error('Error reading languagelocale:', error);
            warnings.push("Language names couldn't be loaded.");
        }
    }

    return { languages: buildEnvironmentLanguages(lcids, baseLcid, locales), warnings };
}
