import type { DataModel } from '../types';

/**
 * Turns a site's primary domain name (`mspp_primarydomainname`, for example `contoso.powerappsportals.com`) into its
 * URL. A value that already starts with `http://` or `https://` is kept; a bare domain gets `https://`. Anything else
 * (empty, another scheme, not a valid URL) gives `null`, so only web links reach the page.
 *
 * @param primaryDomainName - The site's primary domain name, if set.
 * @returns The site URL, or `null`.
 */
export function siteUrl(primaryDomainName: string | null | undefined): string | null {
    const value = primaryDomainName?.trim();
    if (!value) return null;
    const candidate = /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`;
    try {
        const url = new URL(candidate);
        return url.protocol === 'https:' || url.protocol === 'http:' ? url.href.replace(/\/$/, '') : null;
    } catch {
        return null;
    }
}

/**
 * Reads a site's data model from `powerpagesite.datamodelversion`, by its major version: `1` (for example `1.0`) is
 * the standard data model (`adx_*` tables) and `2` (for example `2.0`, the value seen on enhanced sites) the enhanced
 * data model (`mspp_*` tables), the same numbers as the Power Platform CLI's `--modelVersion`.
 *
 * @param version - The `datamodelversion` value, if any.
 * @returns `'standard'`, `'enhanced'`, or `null` when the value is missing or not one of these.
 */
export function dataModelOf(version: string | number | null | undefined): DataModel | null {
    const major = /^(\d+)(?:\.\d+)*$/.exec(String(version ?? '').trim())?.[1];
    if (major === '1') return 'standard';
    if (major === '2') return 'enhanced';
    return null;
}

/**
 * Checks that a value is an https URL, for example a service endpoint entered in the settings.
 *
 * @param value - The value.
 * @returns Whether it parses as a URL with the https scheme.
 */
export function isHttpsUrl(value: string): boolean {
    try {
        return new URL(value.trim()).protocol === 'https:';
    } catch {
        return false;
    }
}
