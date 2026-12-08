/**
 * Reads the records Export data writes, from the source environment (PPTB's primary connection), and saves the data
 * package. Reads Dataverse only; saving writes only the file the user picks.
 */
import { associationFetch, countFetch, EXPORT_PAGE_SIZE, fieldFromRow, nextPagingCookie, pageFetch } from '../core';
import type { ExportedAssociation, ExportedRecord, SchemaEntity, SchemaField, SchemaRelationship } from '../types';

/** Asks Dataverse for formatted values and lookup table names alongside the raw values. */
const ANNOTATIONS: Record<string, string> = { Prefer: 'odata.include-annotations="*"' };
/** Source ids per association query, to keep the FetchXML short. */
const ASSOCIATION_CHUNK = 200;

/**
 * Counts the records of a schema table, respecting its filter.
 *
 * @param entity - The schema table.
 * @returns The count, or `null` when Dataverse can't count it (aggregates stop at 50,000 records).
 */
export async function countRecords(entity: SchemaEntity): Promise<number | null> {
    try {
        const result = await window.dataverseAPI.fetchXmlQuery(countFetch(entity));
        const count = Number(result.value[0]?.recordcount);
        return Number.isFinite(count) ? count : null;
    } catch {
        return null;
    }
}

/**
 * Reads every record of a schema table, a page of 5,000 at a time.
 *
 * @param entity - The schema table.
 * @param fields - The fields to export (those still in the table).
 * @param onProgress - Called after each page with the number of records read so far.
 * @param shouldStop - Checked before each page; when it returns true, reading stops and the records read so far are
 * returned.
 * @returns The records.
 */
export async function readRecords(
    entity: SchemaEntity,
    fields: readonly SchemaField[],
    onProgress: (read: number) => void,
    shouldStop: () => boolean,
): Promise<ExportedRecord[]> {
    const records: ExportedRecord[] = [];
    const columns = fields.map((f) => f.name);
    let page = 1;
    let cookie: string | null = null;
    for (;;) {
        if (shouldStop()) break;
        const result = (await window.dataverseAPI.fetchXmlQuery(pageFetch(entity, columns, page, cookie), undefined, ANNOTATIONS)) as {
            value: Record<string, unknown>[];
        } & Record<string, unknown>;
        for (const row of result.value) {
            const id = row[entity.primaryIdField];
            if (typeof id !== 'string') continue;
            records.push({
                id,
                fields: fields.map((f) => fieldFromRow(row, f)).filter((f) => f !== null),
            });
        }
        onProgress(records.length);
        const more = result['@Microsoft.Dynamics.CRM.morerecords'];
        if (more === false || (more === undefined && result.value.length < EXPORT_PAGE_SIZE)) break;
        cookie = nextPagingCookie(result['@Microsoft.Dynamics.CRM.fetchxmlpagingcookie']);
        page += 1;
    }
    return records;
}

/**
 * Reads the associations of a many-to-many relationship for the exported records of a table. The intersect table's
 * columns are taken to be the two tables' primary keys, which holds for relationships between different tables;
 * reflexive relationships aren't read.
 *
 * @param entity - The schema table that owns the relationship.
 * @param relationship - The relationship.
 * @param sourceIds - The ids of the exported records.
 * @returns The associations, one per source record that has any.
 * @throws When the relationship is reflexive or Dataverse refuses the query.
 */
export async function readAssociations(entity: SchemaEntity, relationship: SchemaRelationship, sourceIds: readonly string[]): Promise<ExportedAssociation[]> {
    if (relationship.isReflexive) throw new Error('Reflexive relationships aren’t exported yet.');
    const sourceColumn = entity.primaryIdField;
    const targetColumn = relationship.m2mTargetEntityPrimaryKey;
    const targets = new Map<string, string[]>();
    for (let i = 0; i < sourceIds.length; i += ASSOCIATION_CHUNK) {
        const chunk = sourceIds.slice(i, i + ASSOCIATION_CHUNK);
        const result = await window.dataverseAPI.fetchXmlQuery(associationFetch(relationship.relatedEntityName, sourceColumn, targetColumn, chunk));
        for (const row of result.value) {
            const source = row[sourceColumn];
            const target = row[targetColumn];
            if (typeof source !== 'string' || typeof target !== 'string') continue;
            const list = targets.get(source) ?? [];
            list.push(target);
            targets.set(source, list);
        }
    }
    return [...targets].map(([sourceId, targetIds]) => ({
        relationshipName: relationship.name,
        sourceId,
        targetEntity: relationship.m2mTargetEntity,
        targetIdField: targetColumn,
        targetIds,
    }));
}

/**
 * Asks where to save the data package and writes it.
 *
 * @param bytes - The `.zip` file's bytes.
 * @param defaultName - The file name the save dialog suggests.
 * @returns The saved path, or `null` when the user cancelled.
 */
export async function saveDataPackage(bytes: Uint8Array, defaultName = 'data.zip'): Promise<string | null> {
    return window.toolboxAPI.fileSystem.saveFile(defaultName, bytes, [{ name: 'Data package', extensions: ['zip'] }]);
}
