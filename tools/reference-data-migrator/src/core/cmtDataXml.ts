/**
 * Turns Dataverse records into `data.xml`, the data file of Microsoft's Configuration Migration Tool (CMT), and
 * builds the `.zip` package the CMT reads. Pure functions: no PPTB, no I/O.
 *
 * Like `data_schema.xml`, the format follows the CMT's data file as far as it is publicly known; it hasn't been checked
 * against files the CMT wrote yet.
 */
import { strToU8, zipSync } from 'fflate';
import type { ExportedAssociation, ExportedEntity, ExportedField, SchemaField } from '../types';
import { escapeXml } from './cmtSchemaXml';

const FORMATTED = '@OData.Community.Display.V1.FormattedValue';
const LOOKUP_TABLE = '@Microsoft.Dynamics.CRM.lookuplogicalname';

/** Field types the export doesn't write yet (their values are left out and reported). */
export const UNEXPORTED_TYPES: ReadonlySet<string> = new Set(['partylist']);

/**
 * Writes a Dataverse date and time the way .NET's round-trip format does (`2024-01-31T09:30:00.0000000Z`).
 *
 * @param value - The Web API value, for example `2024-01-31T09:30:00Z`.
 * @returns The value with seven fractional digits.
 */
export function formatDateTime(value: string): string {
    const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d+))?(Z|[+-]\d{2}:\d{2})?$/.exec(value);
    if (!match) return value;
    return `${match[1]}.${(match[2] ?? '').padEnd(7, '0').slice(0, 7)}${match[3] ?? 'Z'}`;
}

/**
 * Reads one column of a Web API record (from FetchXML with annotations) as a `data.xml` field.
 *
 * @param row - The record as the Web API returned it.
 * @param field - The schema field.
 * @returns The field, or `null` when the record has no value for it or its type isn't exported.
 */
export function fieldFromRow(row: Record<string, unknown>, field: SchemaField): ExportedField | null {
    if (UNEXPORTED_TYPES.has(field.type)) return null;
    if (field.type === 'entityreference' || field.type === 'owner') {
        const key = `_${field.name}_value`;
        const id = row[key];
        if (typeof id !== 'string' || !id) return null;
        const table = row[`${key}${LOOKUP_TABLE}`];
        const name = row[`${key}${FORMATTED}`];
        return {
            name: field.name,
            value: id,
            lookupEntity: typeof table === 'string' ? table : (field.lookupType?.split('|')[0] ?? undefined),
            lookupEntityName: typeof name === 'string' ? name : undefined,
        };
    }
    const raw = row[field.name];
    if (raw === null || raw === undefined || raw === '') return null;
    switch (field.type) {
        case 'bool':
            return { name: field.name, value: raw === true || raw === 'true' || raw === 1 ? 'True' : 'False' };
        case 'datetime':
            return { name: field.name, value: formatDateTime(String(raw)) };
        case 'optionsetvaluecollection':
            return {
                name: field.name,
                value: String(raw)
                    .split(',')
                    .map((v) => `[${v.trim()}]`)
                    .join(''),
            };
        default:
            return { name: field.name, value: String(raw) };
    }
}

function fieldXml(field: ExportedField): string {
    const lookup = field.lookupEntity
        ? ` lookupentity="${escapeXml(field.lookupEntity)}"${field.lookupEntityName ? ` lookupentityname="${escapeXml(field.lookupEntityName)}"` : ''}`
        : '';
    return `        <field name="${escapeXml(field.name)}" value="${escapeXml(field.value)}"${lookup} />`;
}

function associationXml(association: ExportedAssociation): string {
    return [
        `      <m2mrelationship sourceid="${escapeXml(association.sourceId)}" targetentityname="${escapeXml(association.targetEntity)}" targetentitynameidfield="${escapeXml(association.targetIdField)}" m2mrelationshipname="${escapeXml(association.relationshipName)}">`,
        '        <targetids>',
        ...association.targetIds.map((id) => `          <targetid>${escapeXml(id)}</targetid>`),
        '        </targetids>',
        '      </m2mrelationship>',
    ].join('\r\n');
}

function entityXml(entity: ExportedEntity): string {
    const lines = [`  <entity name="${escapeXml(entity.name)}" displayname="${escapeXml(entity.displayName)}">`];
    if (entity.records.length === 0) lines.push('    <records />');
    else {
        lines.push('    <records>');
        for (const record of entity.records) {
            lines.push(`      <record id="${escapeXml(record.id)}">`, ...record.fields.map(fieldXml), '      </record>');
        }
        lines.push('    </records>');
    }
    if (entity.associations.length === 0) lines.push('    <m2mrelationships />');
    else lines.push('    <m2mrelationships>', ...entity.associations.map(associationXml), '    </m2mrelationships>');
    lines.push('  </entity>');
    return lines.join('\r\n');
}

/**
 * Writes the exported tables as `data.xml`.
 *
 * @param entities - The exported tables, in schema order.
 * @param timestamp - When the export ran.
 * @returns The XML, with CRLF line endings.
 */
export function serializeData(entities: readonly ExportedEntity[], timestamp: Date): string {
    return [
        '<?xml version="1.0" encoding="utf-8"?>',
        `<entities xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" timestamp="${timestamp.toISOString()}">`,
        ...entities.map(entityXml),
        '</entities>',
        '',
    ].join('\r\n');
}

/** `[Content_Types].xml` of the data package. */
export const CONTENT_TYPES_XML =
    '<?xml version="1.0" encoding="utf-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/octet-stream" /></Types>';

/**
 * Builds the data package: a `.zip` with `data.xml`, `data_schema.xml` and `[Content_Types].xml`, as the CMT writes
 * it.
 *
 * @param dataXml - The `data.xml` content.
 * @param schemaXml - The `data_schema.xml` content.
 * @returns The zip file's bytes.
 */
export function buildDataPackage(dataXml: string, schemaXml: string): Uint8Array {
    return zipSync({
        '[Content_Types].xml': strToU8(CONTENT_TYPES_XML),
        'data.xml': strToU8(dataXml),
        'data_schema.xml': strToU8(schemaXml),
    });
}
