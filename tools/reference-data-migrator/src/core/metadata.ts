/**
 * Turns raw Dataverse metadata (as the Web API returns it) into the tool's table and column models, and decides
 * which CMT field type each column maps to. Pure functions: no PPTB, no I/O.
 *
 * The type mapping follows the Configuration Migration Tool's `data_schema.xml` as far as it is publicly known; it
 * hasn't been checked against files the CMT wrote yet.
 */
import type { ColumnInfo, ManyToManyInfo, SchemaFieldType, TableInfo, TableSource } from '../types';

/** A raw metadata row from the Web API. */
type Raw = Record<string, unknown>;

/** The user-localized label of a Dataverse `Label` (`DisplayName`), or `null`. */
export function labelOf(label: unknown): string | null {
    if (!label || typeof label !== 'object') return null;
    const localized = (label as { UserLocalizedLabel?: { Label?: unknown } | null }).UserLocalizedLabel;
    const text = localized?.Label;
    return typeof text === 'string' && text.trim() ? text : null;
}

function text(row: Raw, key: string): string | null {
    const value = row[key];
    return typeof value === 'string' && value ? value : null;
}

/** Dataverse `AttributeType` values and the CMT type each maps to. */
const TYPE_BY_ATTRIBUTE_TYPE: Record<string, SchemaFieldType> = {
    String: 'string',
    Memo: 'string',
    Integer: 'number',
    BigInt: 'bigint',
    Decimal: 'decimal',
    Double: 'float',
    Money: 'money',
    Boolean: 'bool',
    DateTime: 'datetime',
    Picklist: 'optionsetvalue',
    State: 'state',
    Status: 'status',
    Lookup: 'entityreference',
    Customer: 'entityreference',
    Owner: 'owner',
    PartyList: 'partylist',
    Uniqueidentifier: 'guid',
};

/** What `mapAttributeType` decides for one column. */
export interface AttributeMapping {
    schemaType: SchemaFieldType | null;
    unsupportedReason: string | null;
}

/**
 * Decides the CMT type of a column, or why it can't be migrated.
 *
 * Image and file columns aren't supported by the CMT; columns that are part of another column (`AttributeOf`, such
 * as the `…name` of a lookup) and columns Dataverse doesn't accept on create or update are left out, except the
 * primary key.
 *
 * @param attribute - The raw attribute metadata, read without `$select` so the derived-type properties are present.
 * @returns The CMT type, or `null` with the reason.
 */
export function mapAttributeType(attribute: Raw): AttributeMapping {
    const attributeType = text(attribute, 'AttributeType') ?? '';
    const typeName = (attribute.AttributeTypeName as { Value?: string } | undefined)?.Value ?? '';
    const isPrimaryId = attribute.IsPrimaryId === true;

    if (typeName === 'ImageType') return { schemaType: null, unsupportedReason: 'Image columns aren’t supported.' };
    if (typeName === 'FileType') return { schemaType: null, unsupportedReason: 'File columns aren’t supported.' };
    if (text(attribute, 'AttributeOf')) return { schemaType: null, unsupportedReason: 'Part of another column.' };
    if (!isPrimaryId && attribute.IsValidForCreate === false && attribute.IsValidForUpdate === false) {
        return { schemaType: null, unsupportedReason: 'Read-only: can’t be set on create or update.' };
    }
    if (typeName === 'MultiSelectPicklistType') return { schemaType: 'optionsetvaluecollection', unsupportedReason: null };
    const schemaType = TYPE_BY_ATTRIBUTE_TYPE[attributeType] ?? null;
    if (!schemaType) return { schemaType: null, unsupportedReason: `${attributeType || typeName || 'This'} columns aren’t supported.` };
    return { schemaType, unsupportedReason: null };
}

/**
 * Builds the tool's model of a column from its raw metadata.
 *
 * @param attribute - The raw attribute metadata.
 * @returns The column.
 */
export function toColumnInfo(attribute: Raw): ColumnInfo {
    const logicalName = text(attribute, 'LogicalName') ?? '';
    const { schemaType, unsupportedReason } = mapAttributeType(attribute);
    const targets = Array.isArray(attribute.Targets) ? attribute.Targets.filter((t): t is string => typeof t === 'string') : [];
    return {
        logicalName,
        displayName: labelOf(attribute.DisplayName) ?? logicalName,
        attributeType: text(attribute, 'AttributeType') ?? '',
        schemaType,
        unsupportedReason,
        isPrimaryId: attribute.IsPrimaryId === true,
        isPrimaryName: attribute.IsPrimaryName === true,
        isCustom: attribute.IsCustomAttribute === true,
        lookupTargets: schemaType === 'entityreference' || schemaType === 'owner' || schemaType === 'partylist' ? targets : [],
    };
}

/**
 * Builds the columns of a table, sorted with the primary key first and then by display name.
 *
 * @param attributes - The raw attributes of the table.
 * @returns The columns.
 */
export function toColumns(attributes: readonly Raw[]): ColumnInfo[] {
    return attributes
        .map(toColumnInfo)
        .filter((c) => c.logicalName)
        .sort((a, b) => Number(b.isPrimaryId) - Number(a.isPrimaryId) || a.displayName.localeCompare(b.displayName));
}

/**
 * Builds the tool's model of a table from its raw entity metadata.
 *
 * @param entity - The raw entity metadata.
 * @returns The table, or `null` when the row has no logical name or primary key.
 */
export function toTableInfo(entity: Raw): TableInfo | null {
    const logicalName = text(entity, 'LogicalName');
    const primaryIdField = text(entity, 'PrimaryIdAttribute');
    if (!logicalName || !primaryIdField) return null;
    return {
        logicalName,
        displayName: labelOf(entity.DisplayName) ?? logicalName,
        metadataId: (text(entity, 'MetadataId') ?? '').toLowerCase(),
        objectTypeCode: typeof entity.ObjectTypeCode === 'number' ? entity.ObjectTypeCode : null,
        primaryIdField,
        primaryNameField: text(entity, 'PrimaryNameAttribute'),
        isCustom: entity.IsCustomEntity === true,
    };
}

/**
 * Whether a table belongs to a publisher. Dataverse doesn't link tables to publishers, so this goes by the logical
 * name: a publisher's tables start with its customization prefix and an underscore (`contoso_project`).
 *
 * @param logicalName - The table's logical name.
 * @param prefix - The publisher's customization prefix, without the underscore.
 * @returns True when the name starts with the prefix.
 */
export function hasPublisherPrefix(logicalName: string, prefix: string): boolean {
    return prefix !== '' && logicalName.toLowerCase().startsWith(`${prefix.toLowerCase()}_`);
}

/**
 * The tables of the chosen solutions or publishers, as the Tables step lists them.
 *
 * @param tables - Every table of the environment.
 * @param source - Whether tables come from solutions or publishers.
 * @param solutionTables - The table metadata ids of each chosen solution (by solution).
 * @param publisherPrefixes - The customization prefixes of the chosen publishers (by publisher).
 * @returns The tables in any of the chosen solutions, or starting with any of the chosen prefixes; none when nothing
 * is chosen.
 */
export function tablesFromSource(
    tables: readonly TableInfo[],
    source: TableSource,
    solutionTables: readonly ReadonlySet<string>[],
    publisherPrefixes: readonly string[],
): TableInfo[] {
    if (source === 'solution') {
        if (solutionTables.length === 0) return [];
        return tables.filter((t) => solutionTables.some((ids) => ids.has(t.metadataId)));
    }
    if (publisherPrefixes.length === 0) return [];
    return tables.filter((t) => publisherPrefixes.some((prefix) => hasPublisherPrefix(t.logicalName, prefix)));
}

/** FetchXML listing the visible solutions (`isvisible` = 1), with the columns the solution picker reads. */
export const VISIBLE_SOLUTIONS_FETCH = `<fetch>
  <entity name="solution">
    <attribute name="solutionid" />
    <attribute name="uniquename" />
    <attribute name="friendlyname" />
    <filter type="and">
      <condition attribute="isvisible" operator="eq" value="1" />
    </filter>
  </entity>
</fetch>`;

/** The solution component type of a table (`solutioncomponent.componenttype`). */
export const TABLE_COMPONENT_TYPE = 1;

/** FetchXML counting the table components of each solution. */
export const SOLUTION_TABLE_COUNT_FETCH = `<fetch aggregate="true">
  <entity name="solutioncomponent">
    <attribute name="solutionid" groupby="true" alias="solutionid" />
    <attribute name="solutioncomponentid" aggregate="count" alias="tablecount" />
    <filter>
      <condition attribute="componenttype" operator="eq" value="${TABLE_COMPONENT_TYPE}" />
    </filter>
  </entity>
</fetch>`;

/**
 * Reads the result of {@link SOLUTION_TABLE_COUNT_FETCH}.
 *
 * @param rows - The result rows: the solution id (`solutionid`) and its table count (`tablecount`).
 * @returns The number of tables of each solution, by lower-case solution id; solutions without tables aren't in it.
 */
export function tableCountsBySolution(rows: readonly Record<string, unknown>[]): Map<string, number> {
    const counts = new Map<string, number>();
    for (const row of rows) {
        const id = row.solutionid ?? row._solutionid_value;
        const count = Number(row.tablecount);
        if (typeof id === 'string' && id && Number.isFinite(count) && count > 0) counts.set(id.toLowerCase(), count);
    }
    return counts;
}

/** Tables the CMT can't migrate, by logical name. */
const UNSUPPORTED_TABLES = new Set(['calendar', 'calendarrule']);

/**
 * Whether a table can be added to a schema: it must be visible in the table lists, not an intersect table, and not
 * one the CMT doesn't support (calendars).
 *
 * @param entity - The raw entity metadata.
 * @returns True when the table can be migrated.
 */
export function isMigratableTable(entity: Raw): boolean {
    const logicalName = text(entity, 'LogicalName') ?? '';
    if (UNSUPPORTED_TABLES.has(logicalName)) return false;
    if (entity.IsIntersect === true) return false;
    const validForAdvancedFind = entity.IsValidForAdvancedFind;
    return validForAdvancedFind !== false;
}

/**
 * Builds the many-to-many relationships of a table from raw relationship metadata.
 *
 * @param relationships - The raw `ManyToManyRelationships` rows.
 * @returns The relationships, sorted by schema name.
 */
export function toManyToMany(relationships: readonly Raw[]): ManyToManyInfo[] {
    return relationships
        .map((r) => ({
            schemaName: text(r, 'SchemaName') ?? '',
            entity1: text(r, 'Entity1LogicalName') ?? '',
            entity2: text(r, 'Entity2LogicalName') ?? '',
            intersectEntity: text(r, 'IntersectEntityName') ?? '',
        }))
        .filter((r) => r.schemaName && r.entity1 && r.entity2)
        .sort((a, b) => a.schemaName.localeCompare(b.schemaName));
}
