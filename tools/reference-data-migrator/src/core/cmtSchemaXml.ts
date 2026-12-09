/**
 * Writes and reads `data_schema.xml`, the schema file of Microsoft's Configuration Migration Tool (CMT).
 *
 * The format follows the CMT's schema file as far as it is publicly known. It hasn't been checked against files the
 * CMT wrote yet: until it is, a schema saved here may need changes before the CMT accepts it, and the reader accepts
 * any attribute order and ignores attributes it doesn't know.
 *
 * The reader is a small regular-expression parser rather than `DOMParser`, so it also runs in the node test
 * environment. It handles the elements the CMT writes, not arbitrary XML.
 */
import type { MigrationSchema, SchemaEntity, SchemaField, SchemaRelationship } from '../types';

/** Escapes text for an XML attribute or element. */
export function escapeXml(value: string): string {
    return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

/** Reverses {@link escapeXml}, including numeric character references. */
export function unescapeXml(value: string): string {
    return value
        .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
        .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(parseInt(dec, 10)))
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&amp;/g, '&');
}

function attributes(pairs: ReadonlyArray<readonly [string, string | number | boolean | null | undefined]>): string {
    return pairs
        .filter(([, value]) => value !== null && value !== undefined && value !== '')
        .map(([name, value]) => ` ${name}="${escapeXml(String(value))}"`)
        .join('');
}

function fieldXml(field: SchemaField): string {
    return `      <field${attributes([
        ['updateCompare', field.updateCompare ? 'true' : null],
        ['displayname', field.displayName],
        ['name', field.name],
        ['type', field.type],
        ['lookupType', field.lookupType],
        ['customfield', field.customField ? 'true' : 'false'],
        ['primaryKey', field.primaryKey ? 'true' : null],
    ])} />`;
}

function relationshipXml(relationship: SchemaRelationship): string {
    return `      <relationship${attributes([
        ['name', relationship.name],
        ['manyToMany', 'true'],
        ['isreflexive', relationship.isReflexive ? 'true' : 'false'],
        ['relatedEntityName', relationship.relatedEntityName],
        ['m2mTargetEntity', relationship.m2mTargetEntity],
        ['m2mTargetEntityPrimaryKey', relationship.m2mTargetEntityPrimaryKey],
    ])} />`;
}

function entityXml(entity: SchemaEntity): string {
    const lines = [
        `  <entity${attributes([
            ['name', entity.name],
            ['displayname', entity.displayName],
            ['etc', entity.objectTypeCode],
            ['primaryidfield', entity.primaryIdField],
            ['primarynamefield', entity.primaryNameField],
            ['disableplugins', entity.disablePlugins ? 'true' : 'false'],
        ])}>`,
        '    <fields>',
        ...entity.fields.map(fieldXml),
        '    </fields>',
    ];
    if (entity.relationships.length > 0) {
        lines.push('    <relationships>', ...entity.relationships.map(relationshipXml), '    </relationships>');
    } else {
        lines.push('    <relationships />');
    }
    if (entity.filter?.trim()) lines.push(`    <filter>${escapeXml(entity.filter.trim())}</filter>`);
    lines.push('  </entity>');
    return lines.join('\r\n');
}

/**
 * Writes a schema as `data_schema.xml`.
 *
 * @param schema - The schema.
 * @returns The XML, with CRLF line endings as the CMT writes them.
 */
export function serializeSchema(schema: MigrationSchema): string {
    return ['<?xml version="1.0" encoding="utf-8"?>', '<entities>', ...schema.entities.map(entityXml), '</entities>', ''].join('\r\n');
}

/** Thrown when a file isn't a schema file the tool can read. */
export class SchemaParseError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'SchemaParseError';
    }
}

/**
 * Reads the attributes of an XML start tag, with lowercase names and unescaped values.
 *
 * @param source - The text of the tag after its name, for example ` name="account" etc="1"`.
 * @returns The attributes by lowercase name.
 */
export function parseAttributes(source: string): Map<string, string> {
    const result = new Map<string, string>();
    for (const match of source.matchAll(/([A-Za-z_][\w.:-]*)\s*=\s*("([^"]*)"|'([^']*)')/g)) {
        result.set(match[1].toLowerCase(), unescapeXml(match[3] ?? match[4] ?? ''));
    }
    return result;
}

/**
 * Removes a leading byte order mark and every XML comment, in one pass from left to right.
 *
 * @remarks
 * Comments don't nest: each `<!--` ends at the first `-->` after it, and text that only forms `<!--` once a
 * comment is removed stays as text. An unterminated comment runs to the end of the content.
 *
 * @param xml - The file content.
 * @returns The content without the byte order mark and the comments.
 */
export function stripXmlComments(xml: string): string {
    const source = xml.startsWith('﻿') ? xml.slice(1) : xml;
    let result = '';
    let position = 0;
    for (;;) {
        const start = source.indexOf('<!--', position);
        if (start === -1) return result + source.slice(position);
        result += source.slice(position, start);
        const end = source.indexOf('-->', start + 4);
        if (end === -1) return result;
        position = end + 3;
    }
}

function flag(attrs: Map<string, string>, name: string): boolean {
    return attrs.get(name.toLowerCase())?.toLowerCase() === 'true';
}

function parseField(source: string): SchemaField | null {
    const attrs = parseAttributes(source);
    const name = attrs.get('name');
    if (!name) return null;
    return {
        name,
        displayName: attrs.get('displayname') || name,
        type: attrs.get('type') || 'string',
        primaryKey: flag(attrs, 'primaryKey'),
        customField: flag(attrs, 'customfield'),
        updateCompare: flag(attrs, 'updateCompare'),
        lookupType: attrs.get('lookuptype') || null,
    };
}

function parseRelationship(source: string): SchemaRelationship | null {
    const attrs = parseAttributes(source);
    const name = attrs.get('name');
    if (!name || !flag(attrs, 'manyToMany')) return null;
    return {
        name,
        isReflexive: flag(attrs, 'isreflexive'),
        relatedEntityName: attrs.get('relatedentityname') ?? '',
        m2mTargetEntity: attrs.get('m2mtargetentity') ?? '',
        m2mTargetEntityPrimaryKey: attrs.get('m2mtargetentityprimarykey') ?? '',
    };
}

function parseEntity(openTag: string, body: string): SchemaEntity {
    const attrs = parseAttributes(openTag);
    const name = attrs.get('name');
    if (!name) throw new SchemaParseError('An <entity> element has no name.');
    const etc = Number(attrs.get('etc'));
    const filter = /<filter\s*>([\s\S]*?)<\/filter>/i.exec(body)?.[1];
    return {
        name,
        displayName: attrs.get('displayname') || name,
        objectTypeCode: Number.isFinite(etc) && attrs.has('etc') ? etc : null,
        primaryIdField: attrs.get('primaryidfield') ?? '',
        primaryNameField: attrs.get('primarynamefield') || null,
        disablePlugins: flag(attrs, 'disableplugins'),
        fields: [...body.matchAll(/<field\b([^>]*?)\/?>/gi)].map((m) => parseField(m[1])).filter((f): f is SchemaField => f !== null),
        relationships: [...body.matchAll(/<relationship\b([^>]*?)\/?>/gi)]
            .map((m) => parseRelationship(m[1]))
            .filter((r): r is SchemaRelationship => r !== null),
        filter: filter?.trim() ? unescapeXml(filter.trim()) : null,
    };
}

/**
 * Reads a `data_schema.xml` file.
 *
 * @param xml - The file content.
 * @returns The schema.
 * @throws {@link SchemaParseError} when the content has no `<entities>` root or an entity has no name.
 */
export function parseSchema(xml: string): MigrationSchema {
    const source = stripXmlComments(xml);
    if (!/<entities\b[^>]*>/i.test(source) && !/<entities\b[^>]*\/>/i.test(source)) {
        throw new SchemaParseError('This isn’t a schema file: it has no <entities> element.');
    }
    const entities: SchemaEntity[] = [];
    for (const match of source.matchAll(/<entity\b([^>]*?)(\/>|>([\s\S]*?)<\/entity\s*>)/gi)) {
        entities.push(parseEntity(match[1], match[3] ?? ''));
    }
    return { entities };
}
