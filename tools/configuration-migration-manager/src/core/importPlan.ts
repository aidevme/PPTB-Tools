/**
 * The pure parts of Import data: turning `data.xml` values into Web API values, the FetchXML that matches records in
 * the target, and the request bodies of each import pass. No PPTB, no I/O.
 *
 * The import runs in passes, as the CMT's does: pass 1 creates or updates each record without its lookups to records
 * in the file (they may not exist yet) and without its state; pass 2 sets those lookups; pass 3 sets `statecode` and
 * `statuscode`; the many-to-many associations come last.
 */
import type { ExportedField, ExportedRecord, SchemaEntity, SchemaField } from '../types';
import { escapeXml } from './cmtSchemaXml';

/** How many IDs or records one matching query asks for. */
export const MATCH_ID_CHUNK = 200;
/** How many records one compare-column query matches. */
export const MATCH_RECORD_CHUNK = 25;

/** The Web API header that bypasses custom synchronous and asynchronous business logic. */
export const BYPASS_HEADER = { 'MSCRM.BypassBusinessLogicExecution': 'CustomSync,CustomAsync' } as const;

/** The tables user references point to; Import data maps them in the Users step. */
export const USER_TABLES: ReadonlySet<string> = new Set(['systemuser', 'team']);

/** Field types Import data doesn't write. */
const UNIMPORTED_TYPES: ReadonlySet<string> = new Set(['partylist']);

/** How a source user is resolved in the target. */
export type UserMode = 'me' | 'keep';

/**
 * Turns a `data.xml` value into the value the Web API expects, for every type except lookups.
 *
 * @param type - The schema field type.
 * @param value - The value as `data.xml` holds it.
 * @returns The Web API value.
 */
export function toWebApiValue(type: string, value: string): unknown {
    switch (type) {
        case 'number':
        case 'optionsetvalue':
        case 'state':
        case 'status':
            return Number.parseInt(value, 10);
        case 'bigint':
        case 'decimal':
        case 'float':
        case 'money':
            return Number(value);
        case 'bool':
            return value.toLowerCase() === 'true' || value === '1';
        case 'optionsetvaluecollection':
            return [...value.matchAll(/\[(-?\d+)\]/g)].map((m) => m[1]).join(',');
        default:
            return value;
    }
}

function isLookup(field: SchemaField | undefined, value: ExportedField): boolean {
    return field?.type === 'entityreference' || field?.type === 'owner' || (!field && Boolean(value.lookupEntity));
}

/**
 * The table a lookup value points to: the one `data.xml` names, else the first of the schema's lookup targets.
 *
 * @param field - The schema field, if the schema has it.
 * @param value - The `data.xml` field.
 * @returns The table's logical name, or `null` when neither says.
 */
export function lookupTableOf(field: SchemaField | undefined, value: ExportedField): string | null {
    return value.lookupEntity || field?.lookupType?.split('|')[0] || null;
}

/**
 * The columns a table's records are matched on when no record has their GUID: the compare columns, else the primary
 * name column, as the CMT does.
 *
 * @param entity - The schema table.
 * @returns The columns; empty when the table has neither.
 */
export function matchFieldsOf(entity: SchemaEntity): SchemaField[] {
    const compare = entity.fields.filter((f) => f.updateCompare && !f.primaryKey);
    if (compare.length > 0) return compare;
    const name = entity.fields.find((f) => f.name === entity.primaryNameField);
    return name ? [name] : [];
}

function normalize(type: string, value: unknown): string | null {
    if (value === null || value === undefined || value === '') return null;
    switch (type) {
        case 'bool':
            return value === true || String(value).toLowerCase() === 'true' || value === 1 ? 'true' : 'false';
        case 'datetime': {
            const time = Date.parse(String(value));
            return Number.isNaN(time) ? String(value) : String(time);
        }
        case 'number':
        case 'bigint':
        case 'decimal':
        case 'float':
        case 'money':
        case 'optionsetvalue':
        case 'state':
        case 'status':
            return String(Number(value));
        default:
            return String(value).trim().toLowerCase();
    }
}

/**
 * The match key of a record from the file: its match column values, normalized so that they compare equal to the
 * same values read from the target ({@link rowMatchKey}).
 *
 * @param record - The record from `data.xml`.
 * @param fields - The match columns.
 * @returns The key.
 */
export function recordMatchKey(record: ExportedRecord, fields: readonly SchemaField[]): string {
    return JSON.stringify(
        fields.map((f) => {
            const value = record.fields.find((v) => v.name === f.name)?.value;
            if (value === undefined) return null;
            return f.type === 'entityreference' || f.type === 'owner' ? normalize('guid', value) : normalize(f.type, toWebApiValue(f.type, value));
        }),
    );
}

/**
 * The match key of a record read from the target with {@link matchFetch}.
 *
 * @param row - The record as the Web API returned it.
 * @param fields - The match columns.
 * @returns The key.
 */
export function rowMatchKey(row: Record<string, unknown>, fields: readonly SchemaField[]): string {
    return JSON.stringify(
        fields.map((f) => (f.type === 'entityreference' || f.type === 'owner' ? normalize('guid', row[`_${f.name}_value`]) : normalize(f.type, row[f.name]))),
    );
}

/**
 * FetchXML that reads which of the given IDs exist in a table.
 *
 * @param table - The table's logical name.
 * @param primaryKey - Its primary key column.
 * @param ids - The IDs (at most {@link MATCH_ID_CHUNK}).
 * @returns The query.
 */
export function idFetch(table: string, primaryKey: string, ids: readonly string[]): string {
    const values = ids.map((id) => `<value>${escapeXml(id)}</value>`).join('');
    return `<fetch no-lock="true"><entity name="${escapeXml(table)}"><attribute name="${escapeXml(primaryKey)}" /><filter><condition attribute="${escapeXml(primaryKey)}" operator="in">${values}</condition></filter></entity></fetch>`;
}

/**
 * FetchXML that finds the target records matching the given records on their match columns.
 *
 * @param entity - The schema table.
 * @param fields - The match columns ({@link matchFieldsOf}).
 * @param records - The records to match (at most {@link MATCH_RECORD_CHUNK}).
 * @returns The query.
 */
export function matchFetch(entity: SchemaEntity, fields: readonly SchemaField[], records: readonly ExportedRecord[]): string {
    const attributes = [entity.primaryIdField, ...fields.map((f) => f.name)].map((name) => `<attribute name="${escapeXml(name)}" />`).join('');
    const filters = records
        .map((record) => {
            const conditions = fields
                .map((f) => {
                    const value = record.fields.find((v) => v.name === f.name)?.value;
                    if (value === undefined || value === '') return `<condition attribute="${escapeXml(f.name)}" operator="null" />`;
                    const literal = f.type === 'bool' ? (toWebApiValue('bool', value) ? '1' : '0') : f.type === 'optionsetvaluecollection' ? String(toWebApiValue(f.type, value)) : value;
                    return `<condition attribute="${escapeXml(f.name)}" operator="eq" value="${escapeXml(literal)}" />`;
                })
                .join('');
            return `<filter type="and">${conditions}</filter>`;
        })
        .join('');
    return `<fetch no-lock="true"><entity name="${escapeXml(entity.name)}">${attributes}<filter type="or">${filters}</filter></entity></fetch>`;
}

/** What the import knows about the target while it builds request bodies. */
export interface WriteContext {
    /** The columns the target table has (logical names). */
    targetColumns: ReadonlySet<string>;
    /** The navigation property of each lookup column, per target table: `column → table → property`. */
    navigationProperties: ReadonlyMap<string, ReadonlyMap<string, string>>;
    /** The entity set name of each table a lookup can point to. */
    entitySets: ReadonlyMap<string, string>;
    /**
     * Resolves a lookup to a record in the target: the target ID (`deferred` when the record is in the file and may
     * not exist before pass 2), or `null` when it can't be resolved.
     */
    resolve: (table: string, id: string, field: SchemaField | undefined) => { id: string; table: string; deferred: boolean } | null;
}

/** The request bodies of one record, per pass. */
export interface RecordWrites {
    /** Pass 1: the columns and the lookups that already resolve in the target. */
    main: Record<string, unknown>;
    /** Pass 2: lookups to records in the file; empty when there are none. */
    lookups: Record<string, unknown>;
    /** Pass 3: `statecode` and `statuscode`; empty when the record has neither. */
    state: Record<string, unknown>;
    /** Lookups left out because they can't be resolved: `column (table id)`. */
    unresolved: string[];
}

/**
 * Builds a record's request bodies for the three record passes. Columns the target doesn't have, the primary key and
 * party lists are left out; the caller adds the primary key when it creates the record.
 *
 * @param record - The record from `data.xml`.
 * @param entity - Its schema table.
 * @param context - What the import knows about the target.
 * @returns The bodies.
 */
export function buildRecordWrites(record: ExportedRecord, entity: SchemaEntity, context: WriteContext): RecordWrites {
    const writes: RecordWrites = { main: {}, lookups: {}, state: {}, unresolved: [] };
    for (const value of record.fields) {
        const field = entity.fields.find((f) => f.name === value.name);
        if (field?.primaryKey || value.name === entity.primaryIdField) continue;
        if (!context.targetColumns.has(value.name)) continue;
        const type = field?.type ?? 'string';
        if (UNIMPORTED_TYPES.has(type)) continue;
        if (isLookup(field, value)) {
            const table = lookupTableOf(field, value);
            const resolved = table ? context.resolve(table, value.value, field) : null;
            const property = resolved
                ? type === 'owner'
                    ? 'ownerid'
                    : context.navigationProperties.get(value.name)?.get(resolved.table)
                : undefined;
            const entitySet = resolved ? context.entitySets.get(resolved.table) : undefined;
            if (!resolved || !property || !entitySet) {
                writes.unresolved.push(`${value.name} (${table ?? '?'} ${value.value})`);
                continue;
            }
            (resolved.deferred ? writes.lookups : writes.main)[`${property}@odata.bind`] = `/${entitySet}(${resolved.id})`;
            continue;
        }
        if (type === 'state' || type === 'status' || value.name === 'statecode' || value.name === 'statuscode') {
            writes.state[value.name] = toWebApiValue(type === 'string' ? (value.name === 'statecode' ? 'state' : 'status') : type, value.value);
            continue;
        }
        writes.main[value.name] = toWebApiValue(type, value.value);
    }
    return writes;
}

/**
 * The user references in the file: lookups and owners pointing to `systemuser` or `team` records.
 *
 * @param entities - The schema tables.
 * @param records - The records per table, keyed by table name.
 * @returns The referenced IDs per user table.
 */
export function userReferences(entities: readonly SchemaEntity[], records: ReadonlyMap<string, readonly ExportedRecord[]>): Map<string, Set<string>> {
    const result = new Map<string, Set<string>>();
    for (const entity of entities) {
        for (const record of records.get(entity.name) ?? []) {
            for (const value of record.fields) {
                const field = entity.fields.find((f) => f.name === value.name);
                if (!isLookup(field, value)) continue;
                const table = lookupTableOf(field, value);
                if (!table || !USER_TABLES.has(table)) continue;
                const ids = result.get(table) ?? new Set<string>();
                ids.add(value.value.toLowerCase());
                result.set(table, ids);
            }
        }
    }
    return result;
}

/**
 * Turns a Dataverse error into a short message, with advice when the bypass privilege is missing.
 *
 * @param error - The error a write threw.
 * @returns The message.
 */
export function writeErrorMessage(error: unknown): string {
    const message = error instanceof Error ? error.message : String(error);
    if (/prvBypassCustomBusinessLogic|BypassBusinessLogicExecution/i.test(message)) {
        return `${message} (You don't have the privilege to bypass custom business logic; turn off "Bypass custom business logic" and analyze again.)`;
    }
    return message;
}

/**
 * True when an associate failed only because the records are already associated.
 *
 * @param error - The error `associate` threw.
 * @returns Whether the association already exists.
 */
export function isDuplicateAssociation(error: unknown): boolean {
    const message = error instanceof Error ? error.message : String(error);
    return /duplicate|already exists|0x80040237/i.test(message);
}

/**
 * Runs `work` over `items`, at most `limit` at a time, in order of start. When `shouldStop` returns true no new item
 * starts; items already running finish.
 *
 * @param items - The items.
 * @param limit - How many run at once.
 * @param work - The work for one item.
 * @param shouldStop - Checked before each item starts.
 */
export async function runPool<T>(items: readonly T[], limit: number, work: (item: T) => Promise<void>, shouldStop: () => boolean = () => false): Promise<void> {
    let next = 0;
    const worker = async () => {
        while (next < items.length && !shouldStop()) {
            const item = items[next++];
            await work(item);
        }
    };
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
}
