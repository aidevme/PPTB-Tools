/**
 * Builds and changes a configuration data schema. Every function returns a new schema and leaves its input as it
 * was, so React state can hold the schema directly. Pure functions: no PPTB, no I/O.
 */
import type { ColumnInfo, ManyToManyInfo, MigrationSchema, SchemaEntity, SchemaField, SchemaRelationship, TableInfo } from '../types';

/** An empty schema. */
export const EMPTY_SCHEMA: MigrationSchema = { entities: [] };

/**
 * Builds the schema field of a column. Columns that can't be migrated aren't fields; callers filter them first.
 *
 * @param column - A column with a CMT type.
 * @param updateCompare - Whether the field is a compare column.
 * @returns The field.
 */
export function toSchemaField(column: ColumnInfo, updateCompare = false): SchemaField {
    return {
        name: column.logicalName,
        displayName: column.displayName,
        type: column.schemaType ?? 'string',
        primaryKey: column.isPrimaryId,
        customField: column.isCustom,
        updateCompare,
        lookupType: column.lookupTargets.length > 0 ? column.lookupTargets.join('|') : null,
    };
}

/**
 * Builds a schema table with every column that can be migrated, as the CMT's **Add Entity** does.
 *
 * @param table - The table.
 * @param columns - The table's columns.
 * @returns The schema table.
 */
export function createSchemaEntity(table: TableInfo, columns: readonly ColumnInfo[]): SchemaEntity {
    return {
        name: table.logicalName,
        displayName: table.displayName,
        objectTypeCode: table.objectTypeCode,
        primaryIdField: table.primaryIdField,
        primaryNameField: table.primaryNameField,
        disablePlugins: false,
        fields: columns.filter((c) => c.schemaType !== null).map((c) => toSchemaField(c)),
        relationships: [],
        filter: null,
    };
}

/**
 * Adds tables to a schema; tables already in it are kept as they are. The tables stay sorted by display name.
 *
 * @param schema - The schema.
 * @param entities - The tables to add.
 * @returns The new schema.
 */
export function addEntities(schema: MigrationSchema, entities: readonly SchemaEntity[]): MigrationSchema {
    const known = new Set(schema.entities.map((e) => e.name));
    const added = entities.filter((e) => !known.has(e.name));
    if (added.length === 0) return schema;
    return { entities: [...schema.entities, ...added].sort((a, b) => a.displayName.localeCompare(b.displayName)) };
}

/**
 * Removes a table from a schema, with the many-to-many relationships of the other tables that point to it.
 *
 * @param schema - The schema.
 * @param name - The logical name of the table.
 * @returns The new schema.
 */
export function removeEntity(schema: MigrationSchema, name: string): MigrationSchema {
    return {
        entities: schema.entities
            .filter((e) => e.name !== name)
            .map((e) =>
                e.relationships.some((r) => r.m2mTargetEntity === name)
                    ? { ...e, relationships: e.relationships.filter((r) => r.m2mTargetEntity !== name) }
                    : e,
            ),
    };
}

/**
 * Changes one table of a schema.
 *
 * @param schema - The schema.
 * @param name - The logical name of the table.
 * @param change - Returns the changed table.
 * @returns The new schema (the same schema when the table isn't in it).
 */
export function updateEntity(schema: MigrationSchema, name: string, change: (entity: SchemaEntity) => SchemaEntity): MigrationSchema {
    if (!schema.entities.some((e) => e.name === name)) return schema;
    return { entities: schema.entities.map((e) => (e.name === name ? change(e) : e)) };
}

/**
 * Sets which columns of a table are exported. The primary key is always kept; the compare setting of columns that
 * stay is kept.
 *
 * @param entity - The schema table.
 * @param columns - All columns of the table.
 * @param selected - The logical names of the columns to export.
 * @returns The changed table.
 */
export function setEntityFields(entity: SchemaEntity, columns: readonly ColumnInfo[], selected: ReadonlySet<string>): SchemaEntity {
    const compare = new Set(entity.fields.filter((f) => f.updateCompare).map((f) => f.name));
    const fields = columns
        .filter((c) => c.schemaType !== null && (c.isPrimaryId || selected.has(c.logicalName)))
        .map((c) => toSchemaField(c, compare.has(c.logicalName)));
    return { ...entity, fields };
}

/**
 * Sets the compare (uniqueness) columns of a table: the columns the import uses to find a matching record in the
 * target. Only columns already in the table can be compare columns.
 *
 * @param entity - The schema table.
 * @param compare - The logical names of the compare columns.
 * @returns The changed table.
 */
export function setCompareFields(entity: SchemaEntity, compare: ReadonlySet<string>): SchemaEntity {
    return { ...entity, fields: entity.fields.map((f) => ({ ...f, updateCompare: compare.has(f.name) })) };
}

/**
 * Builds the schema relationship of a many-to-many relationship, seen from one table.
 *
 * @param relationship - The relationship.
 * @param fromTable - The logical name of the table that owns it in the schema.
 * @param targetPrimaryKey - The primary key column of the table on the other side.
 * @returns The schema relationship.
 */
export function toSchemaRelationship(relationship: ManyToManyInfo, fromTable: string, targetPrimaryKey: string): SchemaRelationship {
    const target = relationship.entity1 === fromTable ? relationship.entity2 : relationship.entity1;
    return {
        name: relationship.schemaName,
        isReflexive: relationship.entity1 === relationship.entity2,
        relatedEntityName: relationship.intersectEntity,
        m2mTargetEntity: target,
        m2mTargetEntityPrimaryKey: targetPrimaryKey,
    };
}

/**
 * The tables a schema table depends on: the targets of its lookups that aren't the table itself. System tables
 * every environment has (users, teams, business units) are left out by the caller's choice of `ignore`.
 *
 * @param entity - The schema table.
 * @returns The logical names of the target tables.
 */
export function lookupTargetsOf(entity: SchemaEntity): string[] {
    const targets = new Set<string>();
    for (const field of entity.fields) {
        if (!field.lookupType || field.type === 'owner') continue;
        for (const target of field.lookupType.split('|')) if (target && target !== entity.name) targets.add(target);
    }
    return [...targets].sort();
}
