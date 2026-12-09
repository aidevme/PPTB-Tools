/**
 * Import data's access to PPTB: reading the data package the user picks, reading the target environment (tables,
 * existing records, the current user) and writing records. The target is the connection the user chose; every call
 * passes it. Only {@link createRecord}, {@link updateRecord} and {@link associateRecords} write to Dataverse, and the
 * import calls them only after the user confirmed.
 */
import { idFetch, MATCH_ID_CHUNK, MATCH_RECORD_CHUNK, matchFetch, rowMatchKey } from '../core';
import type { ExportedRecord, SchemaEntity, SchemaField } from '../types';
import { getColumns } from './metadataService';

/** A connection Import data reads and writes. */
export type ImportTarget = 'primary' | 'secondary';

/** A data package the user picked. */
export interface PickedPackage {
    /** The full path, or the file name when the package came from Export data. */
    path: string;
    bytes: Uint8Array;
}

function toBytes(data: unknown): Uint8Array {
    if (data instanceof Uint8Array) return data;
    if (data instanceof ArrayBuffer) return new Uint8Array(data);
    if (ArrayBuffer.isView(data)) return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    throw new Error('The file couldn’t be read.');
}

/**
 * Opens PPTB's file dialog for a data package and reads the file. Only reads.
 *
 * @returns The package, or `null` when the user cancelled.
 */
export async function pickDataPackage(): Promise<PickedPackage | null> {
    const path = await window.toolboxAPI.fileSystem.selectPath({
        type: 'file',
        title: 'Open a data package',
        buttonLabel: 'Open',
        filters: [{ name: 'Data package', extensions: ['zip'] }],
    });
    if (!path) return null;
    // readBinary returns a Node Buffer, which reaches the tool over IPC as a Uint8Array (or its ArrayBuffer).
    return { path, bytes: toBytes(await window.toolboxAPI.fileSystem.readBinary(path)) };
}

/** What Import data needs to know about one table in the target. */
export interface TargetTable {
    /** The columns that exist and can be written. */
    columns: Set<string>;
    /** The navigation property of each lookup column per referenced table: `column → table → property`. */
    navigationProperties: Map<string, Map<string, string>>;
    entitySet: string;
}

/**
 * Reads a table's columns, lookup navigation properties and entity set name from the target.
 *
 * @param table - The table's logical name.
 * @param target - The target connection.
 * @returns The table, or `null` when the target doesn't have it.
 */
export async function getTargetTable(table: string, target: ImportTarget): Promise<TargetTable | null> {
    let columns;
    try {
        columns = await getColumns(table, target);
    } catch {
        return null;
    }
    const [relationships, keys] = await Promise.all([
        window.dataverseAPI.getEntityRelatedMetadata(table, 'ManyToOneRelationships', ['ReferencingAttribute', 'ReferencedEntity', 'ReferencingEntityNavigationPropertyName'], target),
        getTableKeys(table, target),
    ]);
    const navigationProperties = new Map<string, Map<string, string>>();
    for (const r of relationships.value) {
        const column = r.ReferencingAttribute;
        const referenced = r.ReferencedEntity;
        const property = r.ReferencingEntityNavigationPropertyName;
        if (typeof column !== 'string' || typeof referenced !== 'string' || typeof property !== 'string') continue;
        const byTable = navigationProperties.get(column) ?? new Map<string, string>();
        byTable.set(referenced, property);
        navigationProperties.set(column, byTable);
    }
    return {
        columns: new Set(columns.filter((c) => c.schemaType !== null || c.isPrimaryId).map((c) => c.logicalName)),
        navigationProperties,
        entitySet: keys?.entitySet ?? table,
    };
}

/** A table's entity set name and primary key in the target. */
export interface TableKeys {
    /** The Web API collection, such as `accounts`. */
    entitySet: string;
    primaryKey: string;
}

/**
 * Reads a table's entity set name and primary key from the target's metadata.
 *
 * @param table - The table's logical name.
 * @param target - The target connection.
 * @returns The keys, or `null` when the table isn't found.
 */
export async function getTableKeys(table: string, target: ImportTarget): Promise<TableKeys | null> {
    try {
        const metadata = await window.dataverseAPI.getEntityMetadata(table, true, ['EntitySetName', 'PrimaryIdAttribute'], target);
        if (typeof metadata.EntitySetName !== 'string' || typeof metadata.PrimaryIdAttribute !== 'string') return null;
        return { entitySet: metadata.EntitySetName, primaryKey: metadata.PrimaryIdAttribute };
    } catch {
        return null;
    }
}

/**
 * Finds which of the given IDs exist in a target table.
 *
 * @param table - The table's logical name.
 * @param primaryKey - Its primary key column.
 * @param ids - The IDs to look for.
 * @param target - The target connection.
 * @returns The IDs that exist, lowercase.
 */
export async function findExistingIds(table: string, primaryKey: string, ids: readonly string[], target: ImportTarget): Promise<Set<string>> {
    const found = new Set<string>();
    for (let i = 0; i < ids.length; i += MATCH_ID_CHUNK) {
        const result = await window.dataverseAPI.fetchXmlQuery(idFetch(table, primaryKey, ids.slice(i, i + MATCH_ID_CHUNK)), target);
        for (const row of result.value) {
            const id = row[primaryKey];
            if (typeof id === 'string') found.add(id.toLowerCase());
        }
    }
    return found;
}

/**
 * Matches records on their match columns: compare columns, or the primary name column.
 *
 * @param entity - The schema table.
 * @param fields - The match columns.
 * @param records - The records no target record has the GUID of.
 * @param target - The target connection.
 * @returns The target record ID per match key (the first record when several share a key).
 */
export async function findByMatchColumns(entity: SchemaEntity, fields: readonly SchemaField[], records: readonly ExportedRecord[], target: ImportTarget): Promise<Map<string, string>> {
    const found = new Map<string, string>();
    for (let i = 0; i < records.length; i += MATCH_RECORD_CHUNK) {
        const result = await window.dataverseAPI.fetchXmlQuery(matchFetch(entity, fields, records.slice(i, i + MATCH_RECORD_CHUNK)), target);
        for (const row of result.value) {
            const id = row[entity.primaryIdField];
            const key = rowMatchKey(row, fields);
            if (typeof id === 'string' && !found.has(key)) found.set(key, id.toLowerCase());
        }
    }
    return found;
}

/**
 * Reads the ID of the user running the import, in the target.
 *
 * @param target - The target connection.
 * @returns The user's `systemuserid`.
 */
export async function getCurrentUserId(target: ImportTarget): Promise<string> {
    const result = await window.dataverseAPI.execute({ operationName: 'WhoAmI', operationType: 'function' }, target);
    if (typeof result.UserId !== 'string') throw new Error('Dataverse didn’t return the current user.');
    return result.UserId.toLowerCase();
}

/**
 * Creates a record in the target with the GUID from the file. **Writes to Dataverse.**
 *
 * @param table - The table's logical name.
 * @param body - The record, including its primary key.
 * @param target - The target connection.
 * @param headers - Extra headers, such as the bypass header.
 */
export async function createRecord(table: string, body: Record<string, unknown>, target: ImportTarget, headers?: Record<string, string>): Promise<void> {
    await window.dataverseAPI.create(table, body, target, headers);
}

/**
 * Updates a record in the target with the given columns. **Writes to Dataverse.**
 *
 * @param table - The table's logical name.
 * @param id - The target record's ID.
 * @param body - The columns to set.
 * @param target - The target connection.
 * @param headers - Extra headers, such as the bypass header.
 */
export async function updateRecord(table: string, id: string, body: Record<string, unknown>, target: ImportTarget, headers?: Record<string, string>): Promise<void> {
    await window.dataverseAPI.update(table, id, body, target, headers);
}

/**
 * Associates two records through a many-to-many relationship. **Writes to Dataverse.**
 *
 * @param table - The source record's table.
 * @param id - The source record's ID.
 * @param relationship - The relationship's schema name.
 * @param relatedTable - The other record's table.
 * @param relatedId - The other record's ID.
 * @param target - The target connection.
 * @param headers - Extra headers, such as the bypass header.
 */
export async function associateRecords(
    table: string,
    id: string,
    relationship: string,
    relatedTable: string,
    relatedId: string,
    target: ImportTarget,
    headers?: Record<string, string>,
): Promise<void> {
    await window.dataverseAPI.associate(table, id, relationship, relatedTable, relatedId, target, headers);
}

/**
 * Saves the import log as a text file where the user picks. **Writes the file.**
 *
 * @param text - The log.
 * @returns The saved path, or `null` when the user cancelled.
 */
export async function saveImportLog(text: string): Promise<string | null> {
    return window.toolboxAPI.fileSystem.saveFile('ImportDataDetail.log', text, [{ name: 'Log file', extensions: ['log', 'txt'] }]);
}
