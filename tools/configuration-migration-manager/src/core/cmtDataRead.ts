/**
 * Reads the data package of Microsoft's Configuration Migration Tool (CMT): the `.zip` with `data.xml` and
 * `data_schema.xml`. Pure functions: no PPTB, no I/O.
 */
import { strFromU8, unzipSync } from 'fflate';
import type { ExportedAssociation, ExportedEntity, ExportedField, ExportedRecord, MigrationSchema } from '../types';
import { parseAttributes, parseSchema, SchemaParseError, unescapeXml } from './cmtSchemaXml';

/** Thrown when a file isn't a data package, or its `data.xml` can't be read. */
export class DataPackageError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'DataPackageError';
    }
}

/** The content of a data package. */
export interface DataPackage {
    schema: MigrationSchema;
    /** The records and associations per table, in file order. */
    entities: ExportedEntity[];
}

function parseField(source: string): ExportedField | null {
    const attrs = parseAttributes(source);
    const name = attrs.get('name');
    if (!name) return null;
    return {
        name,
        value: attrs.get('value') ?? '',
        lookupEntity: attrs.get('lookupentity') || undefined,
        lookupEntityName: attrs.get('lookupentityname') || undefined,
    };
}

function parseRecord(openTag: string, body: string): ExportedRecord | null {
    const id = parseAttributes(openTag).get('id');
    if (!id) return null;
    const fields = [...body.matchAll(/<field\b([^>]*?)\/?>/gi)].map((m) => parseField(m[1])).filter((f): f is ExportedField => f !== null);
    return { id, fields };
}

function parseAssociation(openTag: string, body: string): ExportedAssociation | null {
    const attrs = parseAttributes(openTag);
    const sourceId = attrs.get('sourceid');
    const relationshipName = attrs.get('m2mrelationshipname');
    if (!sourceId || !relationshipName) return null;
    return {
        relationshipName,
        sourceId,
        targetEntity: attrs.get('targetentityname') ?? '',
        targetIdField: attrs.get('targetentitynameidfield') ?? '',
        targetIds: [...body.matchAll(/<targetid\s*>([^<]*)<\/targetid\s*>/gi)].map((m) => unescapeXml(m[1].trim())).filter(Boolean),
    };
}

/**
 * Reads a `data.xml` file.
 *
 * @param xml - The file content.
 * @returns The records and many-to-many associations per table.
 * @throws {@link DataPackageError} when the content has no `<entities>` root or an entity has no name.
 */
export function parseData(xml: string): ExportedEntity[] {
    const source = xml.replace(/^﻿/, '').replace(/<!--[\s\S]*?-->/g, '');
    if (!/<entities\b[^>]*\/?>/i.test(source)) throw new DataPackageError('data.xml has no <entities> element.');
    const entities: ExportedEntity[] = [];
    for (const match of source.matchAll(/<entity\b([^>]*?)(\/>|>([\s\S]*?)<\/entity\s*>)/gi)) {
        const attrs = parseAttributes(match[1]);
        const name = attrs.get('name');
        if (!name) throw new DataPackageError('An <entity> element in data.xml has no name.');
        const body = match[3] ?? '';
        const records = [...body.matchAll(/<record\b([^>]*?)(\/>|>([\s\S]*?)<\/record\s*>)/gi)]
            .map((m) => parseRecord(m[1], m[3] ?? ''))
            .filter((r): r is ExportedRecord => r !== null);
        const associations = [...body.matchAll(/<m2mrelationship\b([^>]*?)(\/>|>([\s\S]*?)<\/m2mrelationship\s*>)/gi)]
            .map((m) => parseAssociation(m[1], m[3] ?? ''))
            .filter((a): a is ExportedAssociation => a !== null);
        entities.push({ name, displayName: attrs.get('displayname') || name, records, associations });
    }
    return entities;
}

/**
 * Reads a data package: the `.zip` with `data.xml` and `data_schema.xml` that Export data (or the CMT) writes.
 *
 * @param bytes - The zip file's bytes.
 * @returns The schema and the data.
 * @throws {@link DataPackageError} when the file isn't a zip, misses one of the two files, or a file can't be read.
 */
export function readDataPackage(bytes: Uint8Array): DataPackage {
    let files: Record<string, Uint8Array>;
    try {
        files = unzipSync(bytes);
    } catch {
        throw new DataPackageError('This isn’t a data package: the file isn’t a .zip.');
    }
    const find = (name: string) => Object.entries(files).find(([path]) => path.split('/').pop()?.toLowerCase() === name)?.[1];
    const dataXml = find('data.xml');
    const schemaXml = find('data_schema.xml');
    if (!dataXml || !schemaXml) throw new DataPackageError('This isn’t a data package: it needs data.xml and data_schema.xml.');
    let schema: MigrationSchema;
    try {
        schema = parseSchema(strFromU8(schemaXml));
    } catch (error) {
        throw new DataPackageError(error instanceof SchemaParseError ? `data_schema.xml: ${error.message}` : 'data_schema.xml couldn’t be read.');
    }
    return { schema, entities: parseData(strFromU8(dataXml)) };
}
