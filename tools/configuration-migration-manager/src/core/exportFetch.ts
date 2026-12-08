/**
 * Builds the FetchXML queries Export data runs: a record count and the pages of records of a schema table, merged
 * with the table's own FetchXML filter. Pure functions: no PPTB, no I/O.
 */
import type { SchemaEntity } from '../types';
import { escapeXml, unescapeXml } from './cmtSchemaXml';

/** Records read per FetchXML page (Dataverse's maximum). */
export const EXPORT_PAGE_SIZE = 5000;

/**
 * The parts of a table's FetchXML filter that narrow the records: everything inside its `<entity>` element except
 * the columns and the sort order, which the export sets itself.
 *
 * @param filter - The table's FetchXML filter, or `null`.
 * @returns The inner FetchXML to add to the export's `<entity>`, or an empty string.
 */
export function filterContent(filter: string | null): string {
    if (!filter?.trim()) return '';
    const inner = /<entity\b[^>]*>([\s\S]*)<\/entity>\s*<\/fetch>\s*$/i.exec(filter.trim())?.[1] ?? '';
    // Walk the tags, tracking link-entity depth; drop the main entity's own columns and sort order, keep the rest.
    let result = '';
    let depth = 0;
    let skipping: string | null = null;
    let last = 0;
    for (const match of inner.matchAll(/<(\/?)([A-Za-z-]+)\b[^>]*?(\/?)>/g)) {
        const [tag, closing, rawName, selfClosing] = match;
        const name = rawName.toLowerCase();
        const start = match.index ?? 0;
        if (skipping) {
            if (closing && name === skipping) {
                skipping = null;
                last = start + tag.length;
            }
            continue;
        }
        if (name === 'link-entity' && !selfClosing) depth += closing ? -1 : 1;
        if (depth === 0 && !closing && (name === 'attribute' || name === 'order' || name === 'all-attributes')) {
            result += inner.slice(last, start);
            last = start + tag.length;
            if (!selfClosing) skipping = name;
        }
    }
    return (result + inner.slice(last)).trim();
}

/**
 * Builds the FetchXML that counts a table's records (respecting its filter). Dataverse refuses aggregates over
 * 50,000 records; the caller treats that as "more than 50,000".
 *
 * @param entity - The schema table.
 * @returns The FetchXML.
 */
export function countFetch(entity: SchemaEntity): string {
    return [
        '<fetch aggregate="true">',
        `<entity name="${escapeXml(entity.name)}">`,
        `<attribute name="${escapeXml(entity.primaryIdField)}" aggregate="count" alias="recordcount" />`,
        filterContent(entity.filter),
        '</entity>',
        '</fetch>',
    ].join('');
}

/**
 * Builds the FetchXML for one page of a table's records: the given columns, sorted by the primary key, with the
 * table's filter.
 *
 * @param entity - The schema table.
 * @param columns - The logical names of the columns to read.
 * @param page - The page number, from 1.
 * @param pagingCookie - The paging cookie of the previous page (already decoded), or `null` for the first page.
 * @returns The FetchXML.
 */
export function pageFetch(entity: SchemaEntity, columns: readonly string[], page: number, pagingCookie: string | null): string {
    const cookie = pagingCookie ? ` paging-cookie="${escapeXml(pagingCookie)}"` : '';
    return [
        `<fetch count="${EXPORT_PAGE_SIZE}" page="${page}"${cookie} no-lock="true">`,
        `<entity name="${escapeXml(entity.name)}">`,
        ...[...new Set([entity.primaryIdField, ...columns])].map((c) => `<attribute name="${escapeXml(c)}" />`),
        filterContent(entity.filter),
        `<order attribute="${escapeXml(entity.primaryIdField)}" />`,
        '</entity>',
        '</fetch>',
    ].join('');
}

/**
 * Reads the next page's paging cookie from the `@Microsoft.Dynamics.CRM.fetchxmlpagingcookie` annotation, which wraps
 * the cookie, URL-encoded twice, in a `pagingcookie` attribute.
 *
 * @param annotation - The annotation's value, or `undefined`.
 * @returns The cookie to pass to the next {@link pageFetch}, or `null`.
 */
export function nextPagingCookie(annotation: unknown): string | null {
    if (typeof annotation !== 'string') return null;
    const encoded = /pagingcookie="([^"]*)"/i.exec(annotation)?.[1];
    if (!encoded) return null;
    try {
        return decodeURIComponent(decodeURIComponent(unescapeXml(encoded)));
    } catch {
        return null;
    }
}

/**
 * Builds the FetchXML that reads the associations of a many-to-many relationship for some source records.
 *
 * @param intersectEntity - The relationship's intersect table.
 * @param sourceColumn - The intersect column holding the source record id.
 * @param targetColumn - The intersect column holding the target record id.
 * @param sourceIds - The source record ids (at most a few hundred per query).
 * @returns The FetchXML.
 */
export function associationFetch(intersectEntity: string, sourceColumn: string, targetColumn: string, sourceIds: readonly string[]): string {
    return [
        '<fetch no-lock="true">',
        `<entity name="${escapeXml(intersectEntity)}">`,
        `<attribute name="${escapeXml(sourceColumn)}" />`,
        `<attribute name="${escapeXml(targetColumn)}" />`,
        `<filter><condition attribute="${escapeXml(sourceColumn)}" operator="in">`,
        ...sourceIds.map((id) => `<value>${escapeXml(id)}</value>`),
        '</condition></filter>',
        '</entity>',
        '</fetch>',
    ].join('');
}
