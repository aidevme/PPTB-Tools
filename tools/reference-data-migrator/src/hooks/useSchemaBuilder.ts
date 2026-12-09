import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    addEntities,
    tablesFromSource,
    createSchemaEntity,
    EMPTY_SCHEMA,
    removeEntity,
    setCompareFields,
    setEntityFields,
    toSchemaRelationship,
    updateEntity,
    validateSchema,
} from '../core';
import { getColumns, getManyToMany, getSolutionTableIds, listTables, notify, openSchemaFile, saveSchemaFile } from '../services';
import type { ColumnInfo, ManyToManyInfo, MigrationSchema, SchemaEntity, SchemaIssue, TableSource, TableInfo } from '../types';
import type { Loadable } from './useLoadable';
import { usePublishers, type Publishers } from './usePublishers';
import { useSolutions, type Solutions } from './useSolutions';

/** The steps of the Create schema wizard, in order. */
export const SCHEMA_STEPS = ['start', 'tables', 'columns', 'relationships', 'settings', 'validate'] as const;

/** A step of the Create schema wizard. */
export type SchemaStep = (typeof SCHEMA_STEPS)[number];

/** What {@link useSchemaBuilder} returns: the wizard's state and its actions. */
export interface SchemaBuilder {
    step: SchemaStep;
    setStep: (step: SchemaStep) => void;
    /** The schema being built. */
    schema: MigrationSchema;
    /** The file the schema was loaded from or last saved to. */
    filePath: string | null;
    /** True when the schema changed since it was started, loaded or saved. */
    dirty: boolean;
    /** The source environment's solutions, read by {@link useSolutions}. */
    solutions: Solutions;
    /** The source environment's publishers, read by {@link usePublishers}. */
    publishers: Publishers;
    tables: Loadable<TableInfo[]>;
    /** Whether the Tables step lists the tables of solutions or of publishers. */
    tableSource: TableSource;
    setTableSource: (source: TableSource) => void;
    /** The chosen solutions. */
    solutionIds: string[];
    setSolutionIds: (ids: string[]) => void;
    /** The chosen publishers. */
    publisherIds: string[];
    setPublisherIds: (ids: string[]) => void;
    /** The tables of the chosen solutions or publishers (all of them, including those already in the schema). */
    sourceTables: TableInfo[];
    /** True while the tables of a chosen solution are being read. */
    sourceLoading: boolean;
    /** The table the Columns, Relationships and Import settings steps show. */
    activeTable: string | null;
    setActiveTable: (name: string) => void;
    /** Each table's columns, once read. */
    columns: ReadonlyMap<string, ColumnInfo[]>;
    /** Each table's many-to-many relationships, once read. */
    manyToMany: ReadonlyMap<string, ManyToManyInfo[]>;
    /** Tables whose columns or relationships are being read. */
    busyTables: ReadonlySet<string>;
    /** True while tables are being added. */
    adding: boolean;
    issues: SchemaIssue[];
    startNew: () => void;
    loadSchema: () => Promise<void>;
    addTables: (names: readonly string[]) => Promise<void>;
    removeTable: (name: string) => void;
    setFields: (name: string, selected: ReadonlySet<string>) => void;
    setRelationship: (name: string, relationship: ManyToManyInfo, included: boolean) => void;
    setCompare: (name: string, compare: ReadonlySet<string>) => void;
    setDisablePlugins: (name: string, disable: boolean) => void;
    setAllDisablePlugins: (disable: boolean) => void;
    setFilter: (name: string, filter: string | null) => void;
    removeField: (name: string, field: string) => void;
    save: () => Promise<boolean>;
}

function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

/**
 * The state of the Create schema wizard: the solutions and tables of the source environment, the schema being built,
 * and the actions of each step. Metadata is read from PPTB's primary connection when a step first needs it; a table's
 * columns and relationships are read once and kept.
 *
 * @returns The wizard's state and actions.
 */
export function useSchemaBuilder(): SchemaBuilder {
    const [step, setStep] = useState<SchemaStep>('start');
    const [schema, setSchemaState] = useState<MigrationSchema>(EMPTY_SCHEMA);
    const [dirty, setDirty] = useState(false);
    const [filePath, setFilePath] = useState<string | null>(null);
    const [tables, setTables] = useState<Loadable<TableInfo[]>>({ data: [], loading: false, error: null });
    // The solutions and publishers are read once the wizard leaves the start step.
    const solutions = useSolutions(step !== 'start');
    const publishers = usePublishers(step !== 'start');
    const [tableSource, setTableSource] = useState<TableSource>('solution');
    const [solutionIds, setSolutionIdsState] = useState<string[]>([]);
    const [publisherIds, setPublisherIds] = useState<string[]>([]);
    // Each solution's tables (metadata ids), read once when the solution is first chosen.
    const [solutionTables, setSolutionTables] = useState<Map<string, Set<string>>>(new Map());
    const [activeTable, setActiveTable] = useState<string | null>(null);
    const [columns, setColumns] = useState<Map<string, ColumnInfo[]>>(new Map());
    const [manyToMany, setManyToMany] = useState<Map<string, ManyToManyInfo[]>>(new Map());
    const [busyTables, setBusyTables] = useState<Set<string>>(new Set());
    const [adding, setAdding] = useState(false);
    const requested = useRef({ metadata: false, columns: new Set<string>(), manyToMany: new Set<string>() });

    const setSchema = useCallback((change: (current: MigrationSchema) => MigrationSchema) => {
        setSchemaState((current) => {
            const next = change(current);
            if (next !== current) setDirty(true);
            return next;
        });
    }, []);

    const markBusy = useCallback((name: string, busy: boolean) => {
        setBusyTables((current) => {
            const next = new Set(current);
            if (busy) next.add(name);
            else next.delete(name);
            return next;
        });
    }, []);

    // The tables, read once when the wizard leaves the start step.
    useEffect(() => {
        if (step === 'start' || requested.current.metadata) return;
        requested.current.metadata = true;
        setTables((t) => ({ ...t, loading: true }));
        listTables()
            .then((data) => setTables({ data, loading: false, error: null }))
            .catch((error: unknown) => setTables({ data: [], loading: false, error: messageOf(error) }));
    }, [step]);

    const fetchColumns = useCallback(
        async (name: string): Promise<ColumnInfo[]> => {
            const known = columns.get(name);
            if (known) return known;
            markBusy(name, true);
            try {
                const result = await getColumns(name);
                setColumns((current) => new Map(current).set(name, result));
                return result;
            } finally {
                markBusy(name, false);
            }
        },
        [columns, markBusy],
    );

    // The active table's columns and relationships, read when a step shows them.
    useEffect(() => {
        if (!activeTable) return;
        if ((step === 'columns' || step === 'settings') && !columns.has(activeTable) && !requested.current.columns.has(activeTable)) {
            requested.current.columns.add(activeTable);
            fetchColumns(activeTable).catch((error: unknown) => {
                requested.current.columns.delete(activeTable);
                notify('error', 'Couldn’t read the columns', `${activeTable}: ${messageOf(error)}`);
            });
        }
        if (step === 'relationships' && !manyToMany.has(activeTable) && !requested.current.manyToMany.has(activeTable)) {
            const name = activeTable;
            requested.current.manyToMany.add(name);
            markBusy(name, true);
            getManyToMany(name)
                .then((result) => setManyToMany((current) => new Map(current).set(name, result)))
                .catch((error: unknown) => {
                    requested.current.manyToMany.delete(name);
                    notify('error', 'Couldn’t read the relationships', `${name}: ${messageOf(error)}`);
                })
                .finally(() => markBusy(name, false));
        }
    }, [activeTable, step, columns, manyToMany, fetchColumns, markBusy]);

    // Keep the active table pointing at a table of the schema.
    useEffect(() => {
        if (activeTable && schema.entities.some((e) => e.name === activeTable)) return;
        setActiveTable(schema.entities[0]?.name ?? null);
    }, [schema, activeTable]);

    const setSolutionIds = useCallback(
        (ids: string[]) => {
            setSolutionIdsState(ids);
            for (const id of ids) {
                if (solutionTables.has(id)) continue;
                getSolutionTableIds(id)
                    .then((tableIds) => setSolutionTables((current) => new Map(current).set(id, tableIds)))
                    .catch((error: unknown) => {
                        setSolutionIdsState((current) => current.filter((s) => s !== id));
                        notify('error', 'Couldn’t read the solution’s tables', messageOf(error));
                    });
            }
        },
        [solutionTables],
    );

    const sourceLoading = tableSource === 'solution' && solutionIds.some((id) => !solutionTables.has(id));
    const sourceTables = useMemo(() => {
        const chosenSolutions = solutionIds.map((id) => solutionTables.get(id)).filter((ids): ids is Set<string> => ids !== undefined);
        const prefixes = publishers.data.filter((p) => publisherIds.includes(p.id)).map((p) => p.prefix);
        return tablesFromSource(tables.data, tableSource, chosenSolutions, prefixes);
    }, [tables.data, tableSource, solutionIds, solutionTables, publishers.data, publisherIds]);

    const startNew = useCallback(() => {
        setSchemaState(EMPTY_SCHEMA);
        setFilePath(null);
        setDirty(false);
        setStep('tables');
    }, []);

    const loadSchema = useCallback(async () => {
        try {
            const opened = await openSchemaFile();
            if (!opened) return;
            setSchemaState(opened.schema);
            setFilePath(opened.path);
            setDirty(false);
            setStep('tables');
            notify('success', 'Schema loaded', `${opened.schema.entities.length} table(s) from ${opened.path}.`);
        } catch (error) {
            notify('error', 'Couldn’t load the schema', messageOf(error));
        }
    }, []);

    const addTables = useCallback(
        async (names: readonly string[]) => {
            const known = new Set(schema.entities.map((e) => e.name));
            const toAdd = tables.data.filter((t) => names.includes(t.logicalName) && !known.has(t.logicalName));
            if (toAdd.length === 0) return;
            setAdding(true);
            const failed: string[] = [];
            try {
                // A few tables at a time, so Add all doesn't send hundreds of requests at once.
                const added: SchemaEntity[] = [];
                for (let i = 0; i < toAdd.length; i += 4) {
                    const batch = toAdd.slice(i, i + 4);
                    const results = await Promise.all(
                        batch.map(async (table) => {
                            try {
                                return createSchemaEntity(table, await fetchColumns(table.logicalName));
                            } catch {
                                failed.push(table.displayName);
                                return null;
                            }
                        }),
                    );
                    added.push(...results.filter((e) => e !== null));
                }
                setSchema((current) => addEntities(current, added));
            } finally {
                setAdding(false);
            }
            if (failed.length > 0) notify('error', 'Some tables weren’t added', `Couldn’t read the columns of ${failed.join(', ')}.`);
        },
        [schema, tables.data, fetchColumns, setSchema],
    );

    const removeTable = useCallback((name: string) => setSchema((current) => removeEntity(current, name)), [setSchema]);

    const setFields = useCallback(
        (name: string, selected: ReadonlySet<string>) => {
            const tableColumns = columns.get(name);
            if (!tableColumns) return;
            setSchema((current) => updateEntity(current, name, (e) => setEntityFields(e, tableColumns, selected)));
        },
        [columns, setSchema],
    );

    const removeField = useCallback(
        (name: string, field: string) =>
            setSchema((current) => updateEntity(current, name, (e) => ({ ...e, fields: e.fields.filter((f) => f.name !== field || f.primaryKey) }))),
        [setSchema],
    );

    const setRelationship = useCallback(
        (name: string, relationship: ManyToManyInfo, included: boolean) => {
            const targetName = relationship.entity1 === name ? relationship.entity2 : relationship.entity1;
            const targetKey =
                tables.data.find((t) => t.logicalName === targetName)?.primaryIdField ??
                schema.entities.find((e) => e.name === targetName)?.primaryIdField ??
                `${targetName}id`;
            setSchema((current) =>
                updateEntity(current, name, (e) => {
                    const others = e.relationships.filter((r) => r.name !== relationship.schemaName);
                    return { ...e, relationships: included ? [...others, toSchemaRelationship(relationship, name, targetKey)] : others };
                }),
            );
        },
        [tables.data, schema, setSchema],
    );

    const setCompare = useCallback(
        (name: string, compare: ReadonlySet<string>) => setSchema((current) => updateEntity(current, name, (e) => setCompareFields(e, compare))),
        [setSchema],
    );

    const setDisablePlugins = useCallback(
        (name: string, disable: boolean) => setSchema((current) => updateEntity(current, name, (e) => ({ ...e, disablePlugins: disable }))),
        [setSchema],
    );

    const setAllDisablePlugins = useCallback(
        (disable: boolean) =>
            setSchema((current) =>
                current.entities.every((e) => e.disablePlugins === disable)
                    ? current
                    : { entities: current.entities.map((e) => ({ ...e, disablePlugins: disable })) },
            ),
        [setSchema],
    );

    const setFilter = useCallback(
        (name: string, filter: string | null) =>
            setSchema((current) => updateEntity(current, name, (e) => ({ ...e, filter: filter?.trim() ? filter : null }))),
        [setSchema],
    );

    const save = useCallback(async () => {
        try {
            const defaultName = filePath?.split(/[\\/]/).pop() ?? 'data_schema.xml';
            const path = await saveSchemaFile(schema, defaultName);
            if (!path) return false;
            setFilePath(path);
            setDirty(false);
            notify('success', 'Schema saved', path);
            return true;
        } catch (error) {
            notify('error', 'Couldn’t save the schema', messageOf(error));
            return false;
        }
    }, [schema, filePath]);

    const issues = useMemo(() => validateSchema(schema), [schema]);

    return {
        step,
        setStep,
        schema,
        filePath,
        dirty,
        solutions,
        tables,
        publishers,
        tableSource,
        setTableSource,
        solutionIds,
        setSolutionIds,
        publisherIds,
        setPublisherIds,
        sourceTables,
        sourceLoading,
        activeTable,
        setActiveTable,
        columns,
        manyToMany,
        busyTables,
        adding,
        issues,
        startNew,
        loadSchema,
        addTables,
        removeTable,
        setFields,
        setRelationship,
        setCompare,
        setDisablePlugins,
        setAllDisablePlugins,
        setFilter,
        removeField,
        save,
    };
}
