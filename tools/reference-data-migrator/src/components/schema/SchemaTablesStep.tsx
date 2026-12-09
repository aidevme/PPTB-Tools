import { useMemo, useState } from 'react';
import {
    Badge,
    Body1,
    Button,
    Checkbox,
    mergeClasses,
    MessageBar,
    MessageBarBody,
    SearchBox,
    Spinner,
    Subtitle2,
    Tooltip,
} from '@fluentui/react-components';
import { AddRegular, DeleteRegular, TableSearchRegular } from '@fluentui/react-icons';
import { useRowFlight, type SchemaBuilder } from '../../hooks';
import { useSchemaStepStyles } from '../../styles';
import { SchemaEmptyState } from './SchemaEmptyState';
import { SchemaTableSourcePicker } from './SchemaTableSourcePicker';

/** The most tables the Available list renders at once; a search narrows it down. */
const MAX_SHOWN = 200;

/** Props for {@link SchemaTablesStep}. */
export interface SchemaTablesStepProps {
    builder: SchemaBuilder;
    /** The saved setting **Show only solution(s) that contain table(s)**: where the solution filter starts. */
    onlySolutionsWithTables: boolean;
}

/**
 * The Tables step: on the left, the tables of the chosen solutions or publishers, narrowed by a search (disabled until
 * a solution or publisher is chosen); on the right,
 * the schema's tables. **Add** adds the checked tables with every column that can be migrated, like the CMT's
 * **Add Entity**; **Add all shown** adds every table the filters show. Added rows fly across to the schema list, removed rows fly back.
 */
export function SchemaTablesStep({ builder, onlySolutionsWithTables }: SchemaTablesStepProps) {
    const styles = useSchemaStepStyles();
    const { tables, sourceTables, sourceLoading, tableSource, solutionIds, publisherIds, schema, adding } = builder;
    const [search, setSearch] = useState('');
    const [checked, setChecked] = useState<Set<string>>(new Set());
    const inSchema = useMemo(() => new Set(schema.entities.map((e) => e.name)), [schema]);
    const nothingChosen = (tableSource === 'solution' ? solutionIds : publisherIds).length === 0;

    const filtered = useMemo(() => {
        const query = search.trim().toLowerCase();
        return sourceTables.filter(
            (t) => !inSchema.has(t.logicalName) && (!query || t.displayName.toLowerCase().includes(query) || t.logicalName.includes(query)),
        );
    }, [sourceTables, inSchema, search]);
    const shown = filtered.slice(0, MAX_SHOWN);
    // Added tables fly from Available tables to In the schema, removed ones fly back.
    const flightLists = useMemo(
        () => ({ left: filtered.slice(0, MAX_SHOWN).map((t) => t.logicalName), right: schema.entities.map((e) => e.name) }),
        [filtered, schema],
    );
    const flight = useRowFlight(flightLists);
    const checkedShown = shown.filter((t) => checked.has(t.logicalName)).map((t) => t.logicalName);

    const toggle = (name: string, on: boolean) =>
        setChecked((current) => {
            const next = new Set(current);
            if (on) next.add(name);
            else next.delete(name);
            return next;
        });

    const add = async (names: string[]) => {
        flight.launch(names, 'toRight');
        await builder.addTables(names);
        setChecked(new Set());
    };

    return (
        <>
            <div className={styles.intro}>
                <Body1 className={styles.lead}>
                    Choose the tables to export. Each table is added with every column that can be migrated; you can narrow the columns in the next step.
                </Body1>
            </div>
            {tables.error && (
                <MessageBar intent="error">
                    <MessageBarBody>Couldn’t read the tables: {tables.error}</MessageBarBody>
                </MessageBar>
            )}
            <div className={styles.columns}>
                <section className={styles.panel} aria-label="Available tables">
                    <div className={styles.panelHeader}>
                        <Subtitle2 as="h2" className={styles.panelTitle}>
                            Available tables
                        </Subtitle2>
                        <Badge appearance="tint" color="informative">
                            {filtered.length}
                        </Badge>
                    </div>
                    <SchemaTableSourcePicker builder={builder} onlySolutionsWithTables={onlySolutionsWithTables} />
                    <div className={styles.panelTools}>
                        <SearchBox
                            className={styles.grow}
                            placeholder="Search tables"
                            aria-label="Search tables"
                            appearance="filled-darker"
                            disabled={nothingChosen}
                            value={search}
                            onChange={(_, data) => setSearch(data.value)}
                        />
                    </div>
                    <div className={styles.panelTools}>
                        <Button appearance="primary" icon={<AddRegular />} disabled={checkedShown.length === 0 || adding} onClick={() => void add(checkedShown)}>
                            Add{checkedShown.length > 0 ? ` (${checkedShown.length})` : ''}
                        </Button>
                        <Tooltip content="Add every table the list shows." relationship="description" withArrow>
                            <Button disabled={filtered.length === 0 || adding} onClick={() => void add(filtered.map((t) => t.logicalName))}>
                                Add all shown
                            </Button>
                        </Tooltip>
                        {adding && <Spinner size="tiny" label="Adding…" />}
                    </div>
                    <div className={styles.panelBody}>
                        {/* The tables are read in the background; the spinner shows only once something is chosen. */}
                        {!nothingChosen && (tables.loading || sourceLoading) ? (
                            <Spinner className={styles.empty} label="Reading tables…" />
                        ) : shown.length === 0 ? (
                            <SchemaEmptyState icon={<TableSearchRegular />}>
                                {nothingChosen
                                    ? `Select one or more ${tableSource === 'solution' ? 'solutions' : 'publishers'} to list their tables.`
                                    : 'No tables match, or they’re all in the schema.'}
                            </SchemaEmptyState>
                        ) : (
                            shown.map((t) => (
                                <div key={t.logicalName} ref={flight.leftRef(t.logicalName)} className={styles.row}>
                                    <Checkbox
                                        checked={checked.has(t.logicalName)}
                                        onChange={(_, data) => toggle(t.logicalName, data.checked === true)}
                                        aria-label={t.displayName}
                                    />
                                    <span className={styles.rowMain}>
                                        {t.displayName}
                                        <span className={styles.secondary}>{t.logicalName}</span>
                                    </span>
                                    {t.isCustom && (
                                        <Badge appearance="outline" size="small">
                                            Custom
                                        </Badge>
                                    )}
                                </div>
                            ))
                        )}
                        {filtered.length > MAX_SHOWN && (
                            <div className={styles.row}>
                                <span className={styles.secondary}>
                                    Showing {MAX_SHOWN} of {filtered.length}. Search to narrow the list.
                                </span>
                            </div>
                        )}
                    </div>
                </section>
                {/* As tall as Available tables; its list scrolls when it's longer. */}
                <section className={mergeClasses(styles.panel, styles.followHeight)} aria-label="Schema tables">
                    <div className={styles.panelHeader}>
                        <Subtitle2 as="h2" className={styles.panelTitle}>
                            In the schema
                        </Subtitle2>
                        <Badge appearance="filled" color="brand">
                            {schema.entities.length}
                        </Badge>
                    </div>
                    <div className={mergeClasses(styles.panelBody, styles.fillBody)}>
                        {schema.entities.length === 0 ? (
                            <SchemaEmptyState>No tables yet. Check tables on the left and select Add.</SchemaEmptyState>
                        ) : (
                            schema.entities.map((e) => (
                                <div key={e.name} ref={flight.rightRef(e.name)} className={styles.row}>
                                    <span className={styles.rowMain}>
                                        {e.displayName}
                                        <span className={styles.secondary}>
                                            {e.name} · {e.fields.length} column(s)
                                            {e.relationships.length > 0 ? ` · ${e.relationships.length} relationship(s)` : ''}
                                        </span>
                                    </span>
                                    <Tooltip content={`Remove ${e.displayName} from the schema.`} relationship="label" withArrow>
                                        <Button appearance="subtle" icon={<DeleteRegular />} onClick={() => {
                                                flight.launch([e.name], 'toLeft');
                                                builder.removeTable(e.name);
                                            }} />
                                    </Tooltip>
                                </div>
                            ))
                        )}
                    </div>
                </section>
            </div>
        </>
    );
}
