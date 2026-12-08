/** The three tasks the tool offers, as on the Configuration Migration tool's start screen. */
export type TaskId = 'createSchema' | 'exportData' | 'importData';

/** The accent a task card uses: a Fluent palette, so it follows the light and dark themes. */
export type TaskAccent = 'brand' | 'teal' | 'orange';

/** A task as the start page shows it. */
export interface TaskDefinition {
    id: TaskId;
    /** The card title, for example `Create schema`. */
    title: string;
    /** One or two sentences under the title. */
    description: string;
    /** The step in the Schema → Export → Import order (1 to 3). */
    step: number;
    /** The short step name in the "how it works" strip, for example `Schema`. */
    stepLabel: string;
    accent: TaskAccent;
}

/** A Dataverse connection slot as the tool uses it: the source (primary) and the optional target (secondary). */
export interface ToolConnections {
    /** The primary connection: the source for Create schema and Export data, and the default import target. */
    primary: ToolBoxAPI.Connection | null;
    /** The secondary connection, when PPTB opened the tool with two: the import target. */
    secondary: ToolBoxAPI.Connection | null;
}

/** Whether a task can be started, and why not. */
export type TaskAvailability = { available: true } | { available: false; reason: string };

/** A Dataverse solution, for the Tables step's solution filter. */
export interface SolutionInfo {
    id: string;
    uniqueName: string;
    friendlyName: string;
    /** How many tables the solution contains, or `null` when it couldn't be counted. */
    tableCount: number | null;
}

/** How the Tables step picks the tables it lists: from solutions (recommended) or by publisher. */
export type TableSource = 'solution' | 'publisher';

/** A Dataverse publisher, for the Tables step's publisher filter. */
export interface PublisherInfo {
    id: string;
    uniqueName: string;
    friendlyName: string;
    /** The customization prefix, without the underscore (for example `contoso`). */
    prefix: string;
}

/** A table of the connected environment, as the Create schema steps list it. */
export interface TableInfo {
    logicalName: string;
    displayName: string;
    metadataId: string;
    /** The entity type code (CMT's `etc`), when Dataverse returned one. */
    objectTypeCode: number | null;
    primaryIdField: string;
    primaryNameField: string | null;
    isCustom: boolean;
}

/** The CMT field types (`type` in `data_schema.xml`). */
export type SchemaFieldType =
    | 'string'
    | 'number'
    | 'bigint'
    | 'decimal'
    | 'float'
    | 'money'
    | 'bool'
    | 'datetime'
    | 'optionsetvalue'
    | 'optionsetvaluecollection'
    | 'state'
    | 'status'
    | 'entityreference'
    | 'owner'
    | 'partylist'
    | 'guid';

/** A column of a table, with the CMT type it maps to or why it can't be exported. */
export interface ColumnInfo {
    logicalName: string;
    displayName: string;
    /** Dataverse's `AttributeType`, for example `String` or `Lookup`. */
    attributeType: string;
    /** The CMT type, or `null` when the column can't be migrated. */
    schemaType: SchemaFieldType | null;
    /** Why the column can't be migrated (`schemaType` is `null`). */
    unsupportedReason: string | null;
    isPrimaryId: boolean;
    isPrimaryName: boolean;
    isCustom: boolean;
    /** The tables a lookup points to; empty for other columns. */
    lookupTargets: string[];
}

/** A many-to-many relationship of a table. */
export interface ManyToManyInfo {
    schemaName: string;
    entity1: string;
    entity2: string;
    intersectEntity: string;
}

/** A field of a schema table (`<field>` in `data_schema.xml`). */
export interface SchemaField {
    name: string;
    displayName: string;
    type: SchemaFieldType | string;
    /** True for the table's primary key column. */
    primaryKey: boolean;
    customField: boolean;
    /** True when the field is a compare (uniqueness) column for matching records in the target. */
    updateCompare: boolean;
    /** The target tables of a lookup, separated by `|` as CMT writes them. */
    lookupType: string | null;
}

/** A many-to-many relationship of a schema table (`<relationship>` in `data_schema.xml`). */
export interface SchemaRelationship {
    name: string;
    isReflexive: boolean;
    /** The intersect table. */
    relatedEntityName: string;
    /** The table on the other side. */
    m2mTargetEntity: string;
    m2mTargetEntityPrimaryKey: string;
}

/** A table of the schema (`<entity>` in `data_schema.xml`). */
export interface SchemaEntity {
    name: string;
    displayName: string;
    objectTypeCode: number | null;
    primaryIdField: string;
    primaryNameField: string | null;
    /** CMT's `disableplugins`: plug-ins are bypassed while this table is imported. */
    disablePlugins: boolean;
    fields: SchemaField[];
    relationships: SchemaRelationship[];
    /** A FetchXML filter limiting the exported records, or `null` for every record. */
    filter: string | null;
}

/** A configuration data schema: the tables to export and how to import them. */
export interface MigrationSchema {
    entities: SchemaEntity[];
}

/** A problem validation found in a schema. */
export interface SchemaIssue {
    severity: 'error' | 'warning';
    /** The table the issue is about, or `null` for the whole schema. */
    table: string | null;
    message: string;
    /** Tables that would fix the issue if added (missing dependencies). */
    addTables?: string[];
    /** A field that would fix the issue if removed. */
    removeField?: string;
}

/** A column value of an exported record (`<field>` in `data.xml`). */
export interface ExportedField {
    name: string;
    value: string;
    /** The target table of a lookup. */
    lookupEntity?: string;
    /** The display name of the looked-up record, when Dataverse returned one. */
    lookupEntityName?: string;
}

/** An exported record (`<record>` in `data.xml`). */
export interface ExportedRecord {
    id: string;
    fields: ExportedField[];
}

/** The associations of one record through a many-to-many relationship (`<m2mrelationship>` in `data.xml`). */
export interface ExportedAssociation {
    relationshipName: string;
    sourceId: string;
    targetEntity: string;
    targetIdField: string;
    targetIds: string[];
}

/** The exported records and associations of one table (`<entity>` in `data.xml`). */
export interface ExportedEntity {
    name: string;
    displayName: string;
    records: ExportedRecord[];
    associations: ExportedAssociation[];
}
