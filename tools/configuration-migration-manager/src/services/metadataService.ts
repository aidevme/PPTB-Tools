/**
 * Reads the metadata the Create schema steps need from the source environment (PPTB's primary connection): the
 * solutions, the tables, a table's columns and its many-to-many relationships. Read-only.
 */
import { isMigratableTable, SOLUTION_TABLE_COUNT_FETCH, TABLE_COMPONENT_TYPE, tableCountsBySolution, toColumns, toManyToMany, toTableInfo, VISIBLE_SOLUTIONS_FETCH } from '../core';
import type { ColumnInfo, ManyToManyInfo, PublisherInfo, SolutionInfo, TableInfo } from '../types';

const TABLE_PROPERTIES = [
    'LogicalName',
    'DisplayName',
    'MetadataId',
    'ObjectTypeCode',
    'PrimaryIdAttribute',
    'PrimaryNameAttribute',
    'IsCustomEntity',
    'IsIntersect',
    'IsValidForAdvancedFind',
];

const MANY_TO_MANY_PROPERTIES = ['SchemaName', 'Entity1LogicalName', 'Entity2LogicalName', 'IntersectEntityName'];

function textOf(row: Record<string, unknown>, key: string): string {
    const value = row[key];
    return typeof value === 'string' ? value : '';
}

/**
 * Counts the tables of each solution with one aggregate FetchXML query over `solutioncomponent`.
 *
 * @returns The table count of each solution that has tables, by lower-case solution id; `null` when the query fails
 * (for example when the environment has more solution components than Dataverse aggregates).
 */
async function countSolutionTables(): Promise<Map<string, number> | null> {
    try {
        const result = await window.dataverseAPI.fetchXmlQuery(SOLUTION_TABLE_COUNT_FETCH);
        return tableCountsBySolution(result.value);
    } catch (error) {
        console.warn('Couldn’t count the tables of each solution; listing every solution.', error);
        return null;
    }
}

/**
 * Lists the visible solutions (FetchXML filtered on `isvisible` = 1), managed and unmanaged, sorted by display name,
 * each with its table count (`0` for a solution without tables, `null` for every solution when the tables can't be
 * counted).
 *
 * @returns The solutions, with their table counts.
 */
export async function listSolutions(): Promise<SolutionInfo[]> {
    const [result, counts] = await Promise.all([
        window.dataverseAPI.fetchXmlQuery(VISIBLE_SOLUTIONS_FETCH),
        countSolutionTables(),
    ]);
    return result.value
        .map((s) => {
            const id = textOf(s, 'solutionid');
            return {
                id,
                uniqueName: textOf(s, 'uniquename'),
                friendlyName: textOf(s, 'friendlyname') || textOf(s, 'uniquename'),
                tableCount: counts ? (counts.get(id.toLowerCase()) ?? 0) : null,
            };
        })
        .filter((s) => s.id)
        .sort((a, b) => a.friendlyName.localeCompare(b.friendlyName));
}

/**
 * Lists the publishers that have a customization prefix, sorted by display name.
 *
 * @returns The publishers.
 */
export async function listPublishers(): Promise<PublisherInfo[]> {
    const result = await window.dataverseAPI.queryData('publishers?$select=publisherid,uniquename,friendlyname,customizationprefix');
    return result.value
        .map((p) => ({
            id: textOf(p, 'publisherid'),
            uniqueName: textOf(p, 'uniquename'),
            friendlyName: textOf(p, 'friendlyname') || textOf(p, 'uniquename'),
            prefix: textOf(p, 'customizationprefix'),
        }))
        .filter((p) => p.id && p.prefix)
        .sort((a, b) => a.friendlyName.localeCompare(b.friendlyName));
}

/**
 * Lists the tables that can be added to a schema, sorted by display name.
 *
 * @returns The tables.
 */
export async function listTables(): Promise<TableInfo[]> {
    const result = await window.dataverseAPI.getAllEntitiesMetadata(TABLE_PROPERTIES);
    const rows = result.value as unknown as Record<string, unknown>[];
    return rows
        .filter(isMigratableTable)
        .map(toTableInfo)
        .filter((t): t is TableInfo => t !== null)
        .sort((a, b) => a.displayName.localeCompare(b.displayName));
}

/**
 * Reads the `MetadataId`s of the tables in a solution.
 *
 * @param solutionId - The solution's id.
 * @returns The lower-case metadata ids.
 */
export async function getSolutionTableIds(solutionId: string): Promise<Set<string>> {
    const result = await window.dataverseAPI.queryData(
        `solutioncomponents?$select=objectid&$filter=_solutionid_value eq ${solutionId} and componenttype eq ${TABLE_COMPONENT_TYPE}`,
    );
    return new Set(result.value.map((row) => String(row.objectid).toLowerCase()));
}

/**
 * Reads a table's columns. The attributes are read without `$select`, because `Targets` and `AttributeTypeName` live
 * on the derived attribute types.
 *
 * @param logicalName - The table's logical name.
 * @param target - The connection to read from; the primary one by default (Import data reads the target).
 * @returns The columns, the primary key first.
 */
export async function getColumns(logicalName: string, target?: DataverseAPI.ConnectionTarget): Promise<ColumnInfo[]> {
    const result = await window.dataverseAPI.getEntityRelatedMetadata(logicalName, 'Attributes', undefined, target);
    return toColumns(result.value);
}

/**
 * Reads a table's many-to-many relationships.
 *
 * @param logicalName - The table's logical name.
 * @returns The relationships.
 */
export async function getManyToMany(logicalName: string): Promise<ManyToManyInfo[]> {
    const result = await window.dataverseAPI.getEntityRelatedMetadata(logicalName, 'ManyToManyRelationships', MANY_TO_MANY_PROPERTIES);
    return toManyToMany(result.value);
}
