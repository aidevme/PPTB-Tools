/**
 * Import data's two phases. {@link analyzeImport} reads the target only: which tables and columns exist, whether each
 * record would be created or updated, and how every lookup resolves. {@link runImport} writes the records in passes
 * (records, then lookups to records in the file, then state, then many-to-many associations), a few records at a
 * time, and stops between records when asked.
 */
import {
    BYPASS_HEADER,
    buildRecordWrites,
    isDuplicateAssociation,
    lookupTableOf,
    matchFieldsOf,
    recordMatchKey,
    runPool,
    USER_TABLES,
    userReferences,
    writeErrorMessage,
    type RecordWrites,
    type UserMode,
} from '../core';
import type { ExportedAssociation, ExportedEntity, ExportedRecord, MigrationSchema, SchemaEntity } from '../types';
import {
    associateRecords,
    createRecord,
    findByMatchColumns,
    findExistingIds,
    getCurrentUserId,
    getTableKeys,
    getTargetTable,
    updateRecord,
    type ImportTarget,
    type TargetTable,
} from './importService';

/** How many records are written at once. */
export const WRITE_CONCURRENCY = 4;

/** What the import will do with one record, and what it did. */
export interface RecordPlan {
    /** The record's GUID in the file. */
    sourceId: string;
    /** The GUID it has (or gets) in the target. */
    targetId: string;
    action: 'create' | 'update';
    /** How an updated record was matched: by GUID, or by its compare (or primary name) columns. */
    matchedBy: 'id' | 'columns' | null;
    /** The record's primary name, or its GUID. */
    label: string;
    writes: RecordWrites;
    outcome?: 'created' | 'updated' | 'failed';
}

/** Where a table is in the import. */
export type ImportTableStatus = 'ready' | 'importing' | 'done' | 'failed' | 'stopped' | 'skipped';

/** The analysis of one table, and its import counts. */
export interface ImportTablePlan {
    name: string;
    displayName: string;
    entity: SchemaEntity;
    records: RecordPlan[];
    associations: ExportedAssociation[];
    /** True when the target doesn't have the table; it's skipped. */
    tableMissing: boolean;
    /** Columns in the file that the target table doesn't have (or can't write); they're skipped. */
    missingColumns: string[];
    /** Lookup values that resolve to no record in the file or the target; they're left out. */
    unresolvedLookups: number;
    /** True when the schema asks to bypass custom business logic for this table. */
    bypass: boolean;
    status: ImportTableStatus;
    created: number;
    updated: number;
    failed: number;
    associated: number;
}

/** The outcome of the analysis. */
export interface ImportAnalysis {
    tables: ImportTablePlan[];
    warnings: string[];
    /** The ID of the user running the import, when the file has user references. */
    currentUserId: string | null;
}

/** A write that failed. */
export interface ImportFailure {
    table: string;
    recordId: string;
    label: string;
    pass: 'Create or update' | 'Lookups' | 'State' | 'Associate';
    message: string;
}

/** Progress callbacks of {@link analyzeImport}. */
export interface AnalyzeCallbacks {
    /** Called before each table is analyzed. */
    onTable: (name: string) => void;
}

function labelOf(record: ExportedRecord, entity: SchemaEntity): string {
    return record.fields.find((f) => f.name === entity.primaryNameField)?.value || record.id;
}

/**
 * Analyzes an import against the target, read-only.
 *
 * @param schema - The package's schema.
 * @param data - The package's records.
 * @param target - The target connection.
 * @param userMode - How user references are resolved.
 * @param callbacks - Progress callbacks.
 * @returns The plan per table and the warnings.
 */
export async function analyzeImport(
    schema: MigrationSchema,
    data: readonly ExportedEntity[],
    target: ImportTarget,
    userMode: UserMode,
    callbacks: AnalyzeCallbacks,
): Promise<ImportAnalysis> {
    const warnings: string[] = [];
    const dataByTable = new Map(data.map((d) => [d.name, d]));
    for (const d of data) {
        if (!schema.entities.some((e) => e.name === d.name)) warnings.push(`${d.displayName}: in data.xml but not in data_schema.xml; skipped.`);
    }
    const entities = schema.entities.filter((e) => dataByTable.has(e.name));
    const records = new Map(entities.map((e) => [e.name, dataByTable.get(e.name)!.records]));

    // 1. Tables and matching.
    const targetTables = new Map<string, TargetTable>();
    const idMap = new Map<string, Map<string, string>>();
    const tables: ImportTablePlan[] = [];
    for (const entity of entities) {
        callbacks.onTable(entity.name);
        const file = dataByTable.get(entity.name)!;
        const plan: ImportTablePlan = {
            name: entity.name,
            displayName: entity.displayName,
            entity,
            records: [],
            associations: file.associations,
            tableMissing: false,
            missingColumns: [],
            unresolvedLookups: 0,
            bypass: entity.disablePlugins,
            status: 'ready',
            created: 0,
            updated: 0,
            failed: 0,
            associated: 0,
        };
        tables.push(plan);
        const info = await getTargetTable(entity.name, target);
        if (!info) {
            plan.tableMissing = true;
            plan.status = 'skipped';
            warnings.push(`${entity.displayName}: the table doesn't exist in the target; its ${file.records.length} record(s) are skipped.`);
            continue;
        }
        targetTables.set(entity.name, info);
        const fileColumns = new Set(file.records.flatMap((r) => r.fields.map((f) => f.name)));
        plan.missingColumns = [...fileColumns].filter((c) => c !== entity.primaryIdField && !info.columns.has(c)).sort();

        const existing = await findExistingIds(entity.name, entity.primaryIdField, file.records.map((r) => r.id), target);
        const unmatched = file.records.filter((r) => !existing.has(r.id.toLowerCase()));
        const fields = matchFieldsOf(entity).filter((f) => info.columns.has(f.name));
        const byColumns = fields.length > 0 && unmatched.length > 0 ? await findByMatchColumns(entity, fields, unmatched, target) : new Map<string, string>();
        const ids = new Map<string, string>();
        for (const record of file.records) {
            const sourceId = record.id.toLowerCase();
            const columnMatch = existing.has(sourceId) ? undefined : byColumns.get(recordMatchKey(record, fields));
            const targetId = existing.has(sourceId) ? sourceId : (columnMatch ?? sourceId);
            ids.set(sourceId, targetId);
            plan.records.push({
                sourceId,
                targetId,
                action: existing.has(sourceId) || columnMatch ? 'update' : 'create',
                matchedBy: existing.has(sourceId) ? 'id' : columnMatch ? 'columns' : null,
                label: labelOf(record, entity),
                writes: { main: {}, lookups: {}, state: {}, unresolved: [] },
            });
        }
        idMap.set(entity.name, ids);
    }

    // 2. Lookups to records outside the file: do they exist in the target?
    const users = userReferences(entities, records);
    const external = new Map<string, Set<string>>();
    for (const entity of entities) {
        if (!targetTables.has(entity.name)) continue;
        for (const record of records.get(entity.name) ?? []) {
            for (const value of record.fields) {
                const field = entity.fields.find((f) => f.name === value.name);
                if (!(field?.type === 'entityreference' || field?.type === 'owner' || (!field && value.lookupEntity))) continue;
                const table = lookupTableOf(field, value);
                const id = value.value.toLowerCase();
                if (!table || idMap.get(table)?.has(id)) continue;
                if (USER_TABLES.has(table) && userMode === 'me') continue;
                const set = external.get(table) ?? new Set<string>();
                set.add(id);
                external.set(table, set);
            }
        }
    }
    const referenced = new Set<string>([...external.keys(), ...entities.map((e) => e.name), ...(users.size > 0 ? ['systemuser'] : [])]);
    const keys = new Map<string, { entitySet: string; primaryKey: string }>();
    await Promise.all(
        [...referenced].map(async (table) => {
            const k = await getTableKeys(table, target);
            if (k) keys.set(table, k);
        }),
    );
    const existingExternal = new Map<string, Set<string>>();
    for (const [table, ids] of external) {
        const k = keys.get(table);
        existingExternal.set(table, k ? await findExistingIds(table, k.primaryKey, [...ids], target) : new Set());
    }
    const currentUserId = users.size > 0 ? await getCurrentUserId(target) : null;

    // 3. The request bodies, now that every lookup can be resolved.
    const entitySets = new Map([...keys].map(([table, k]) => [table, k.entitySet]));
    for (const plan of tables) {
        const info = targetTables.get(plan.name);
        if (!info) continue;
        const fileRecords = records.get(plan.name) ?? [];
        for (const [index, record] of fileRecords.entries()) {
            const writes = buildRecordWrites(record, plan.entity, {
                targetColumns: info.columns,
                navigationProperties: info.navigationProperties,
                entitySets,
                resolve: (table, rawId, field) => {
                    const id = rawId.toLowerCase();
                    if (currentUserId && USER_TABLES.has(table) && (field?.type === 'owner' || table === 'systemuser')) {
                        if (userMode === 'me' || !existingExternal.get(table)?.has(id)) return { id: currentUserId, table: 'systemuser', deferred: false };
                        return { id, table, deferred: false };
                    }
                    const mapped = idMap.get(table)?.get(id);
                    if (mapped) return { id: mapped, table, deferred: true };
                    if (existingExternal.get(table)?.has(id)) return { id, table, deferred: false };
                    return null;
                },
            });
            plan.records[index].writes = writes;
            plan.unresolvedLookups += writes.unresolved.length;
        }
        if (plan.unresolvedLookups > 0) {
            warnings.push(`${plan.displayName}: ${plan.unresolvedLookups} lookup value(s) point to records that are neither in the file nor in the target; they're left empty.`);
        }
        if (plan.missingColumns.length > 0) warnings.push(`${plan.displayName}: the target doesn't have these columns, so they're skipped: ${plan.missingColumns.join(', ')}.`);
    }
    return { tables, warnings, currentUserId };
}

/** Progress callbacks of {@link runImport}. */
export interface RunCallbacks {
    /** Called when a pass starts. */
    onPass: (pass: string) => void;
    /** Called after each write changes a table's counts. */
    onTable: (plan: ImportTablePlan) => void;
    /** One line for the import detail log. */
    log: (line: string) => void;
    shouldStop: () => boolean;
}

/** The outcome of {@link runImport}. */
export interface RunOutcome {
    failures: ImportFailure[];
    stopped: boolean;
}

/**
 * Runs the import. **Writes to Dataverse**: creates and updates records, sets their state and associates
 * many-to-many relationships in the target. Call it only after the user confirmed the preview.
 *
 * @param analysis - The analysis; its table plans are updated with the outcome.
 * @param target - The target connection.
 * @param bypass - Whether to bypass custom business logic for the tables the schema marks.
 * @param callbacks - Progress callbacks.
 * @returns The failures, and whether the import was stopped.
 */
export async function runImport(analysis: ImportAnalysis, target: ImportTarget, bypass: boolean, callbacks: RunCallbacks): Promise<RunOutcome> {
    const failures: ImportFailure[] = [];
    const tables = analysis.tables.filter((t) => !t.tableMissing);
    const headersOf = (plan: ImportTablePlan) => (bypass && plan.bypass ? { ...BYPASS_HEADER } : undefined);
    const fail = (plan: ImportTablePlan, record: RecordPlan, pass: ImportFailure['pass'], error: unknown) => {
        const message = writeErrorMessage(error);
        failures.push({ table: plan.displayName, recordId: record.targetId, label: record.label, pass, message });
        callbacks.log(`${plan.name}\t${record.targetId}\t${pass}\tFailed: ${message}`);
    };

    callbacks.onPass('Creating and updating records');
    for (const plan of tables) {
        if (callbacks.shouldStop()) break;
        plan.status = 'importing';
        callbacks.onTable(plan);
        const headers = headersOf(plan);
        await runPool(
            plan.records,
            WRITE_CONCURRENCY,
            async (record) => {
                try {
                    if (record.action === 'create') {
                        await createRecord(plan.name, { ...record.writes.main, [plan.entity.primaryIdField]: record.targetId }, target, headers);
                        record.outcome = 'created';
                        plan.created++;
                    } else {
                        if (Object.keys(record.writes.main).length > 0) await updateRecord(plan.name, record.targetId, record.writes.main, target, headers);
                        record.outcome = 'updated';
                        plan.updated++;
                    }
                    callbacks.log(`${plan.name}\t${record.targetId}\t${record.outcome === 'created' ? 'Create' : 'Update'}\tSucceeded`);
                } catch (error) {
                    record.outcome = 'failed';
                    plan.failed++;
                    fail(plan, record, 'Create or update', error);
                }
                callbacks.onTable(plan);
            },
            callbacks.shouldStop,
        );
        plan.status = callbacks.shouldStop() ? 'stopped' : plan.failed > 0 ? 'failed' : 'done';
        callbacks.onTable(plan);
    }

    const followUp = async (pass: 'Lookups' | 'State', bodyOf: (record: RecordPlan) => Record<string, unknown>) => {
        for (const plan of tables) {
            const todo = plan.records.filter((r) => r.outcome && r.outcome !== 'failed' && Object.keys(bodyOf(r)).length > 0);
            const headers = headersOf(plan);
            await runPool(
                todo,
                WRITE_CONCURRENCY,
                async (record) => {
                    try {
                        await updateRecord(plan.name, record.targetId, bodyOf(record), target, headers);
                        callbacks.log(`${plan.name}\t${record.targetId}\t${pass}\tSucceeded`);
                    } catch (error) {
                        fail(plan, record, pass, error);
                    }
                },
                callbacks.shouldStop,
            );
        }
    };
    if (!callbacks.shouldStop()) {
        callbacks.onPass('Setting lookups to records in the file');
        await followUp('Lookups', (r) => r.writes.lookups);
    }
    if (!callbacks.shouldStop()) {
        callbacks.onPass('Setting record states');
        await followUp('State', (r) => r.writes.state);
    }
    if (!callbacks.shouldStop()) {
        callbacks.onPass('Associating many-to-many relationships');
        const idMaps = new Map(analysis.tables.map((t) => [t.name, new Map(t.records.map((r) => [r.sourceId, r]))]));
        for (const plan of tables) {
            const headers = headersOf(plan);
            const pairs = plan.associations.flatMap((a) => a.targetIds.map((targetId) => ({ a, targetId })));
            await runPool(
                pairs,
                WRITE_CONCURRENCY,
                async ({ a, targetId }) => {
                    const source = idMaps.get(plan.name)?.get(a.sourceId.toLowerCase());
                    if (!source || source.outcome === 'failed' || !source.outcome) return;
                    const related = idMaps.get(a.targetEntity)?.get(targetId.toLowerCase())?.targetId ?? targetId.toLowerCase();
                    try {
                        await associateRecords(plan.name, source.targetId, a.relationshipName, a.targetEntity, related, target, headers);
                        plan.associated++;
                        callbacks.log(`${plan.name}\t${source.targetId}\tAssociate ${a.relationshipName} ${related}\tSucceeded`);
                    } catch (error) {
                        if (isDuplicateAssociation(error)) {
                            callbacks.log(`${plan.name}\t${source.targetId}\tAssociate ${a.relationshipName} ${related}\tAlready associated`);
                        } else {
                            fail(plan, source, 'Associate', error);
                        }
                    }
                    callbacks.onTable(plan);
                },
                callbacks.shouldStop,
            );
        }
    }
    return { failures, stopped: callbacks.shouldStop() };
}
