import { useMemo, useState } from 'react';
import { Badge, Body1, Button, Checkbox, SearchBox, Spinner, Subtitle2, Tooltip, mergeClasses } from '@fluentui/react-components';
import type { SchemaBuilder } from '../../hooks';
import { useSchemaStepStyles } from '../../styles';
import { SchemaEmptyState } from './SchemaEmptyState';
import { SchemaTableList } from './SchemaTableList';

/** Props for {@link SchemaColumnsStep}. */
export interface SchemaColumnsStepProps {
    builder: SchemaBuilder;
}

/**
 * The Columns step: choose a schema table on the left, then the columns to export on the right. The primary key is
 * always exported; columns that can't be migrated are shown disabled with the reason.
 */
export function SchemaColumnsStep({ builder }: SchemaColumnsStepProps) {
    const styles = useSchemaStepStyles();
    const { schema, activeTable, columns, busyTables } = builder;
    const [search, setSearch] = useState('');
    const entity = schema.entities.find((e) => e.name === activeTable);
    const tableColumns = activeTable ? columns.get(activeTable) : undefined;
    const selected = useMemo(() => new Set(entity?.fields.map((f) => f.name) ?? []), [entity]);

    const visible = useMemo(() => {
        const query = search.trim().toLowerCase();
        return (tableColumns ?? []).filter((c) => !query || c.displayName.toLowerCase().includes(query) || c.logicalName.includes(query));
    }, [tableColumns, search]);

    if (schema.entities.length === 0) return <SchemaEmptyState>Add tables in the Tables step first.</SchemaEmptyState>;

    const supported = (tableColumns ?? []).filter((c) => c.schemaType !== null);
    const setAll = (on: boolean) => entity && builder.setFields(entity.name, new Set(on ? supported.map((c) => c.logicalName) : []));
    const toggle = (name: string, on: boolean) => {
        if (!entity) return;
        const next = new Set(selected);
        if (on) next.add(name);
        else next.delete(name);
        builder.setFields(entity.name, next);
    };

    return (
        <>
            <div className={styles.intro}>
                <Body1 className={styles.lead}>Choose the columns to export for each table. Lookups keep their target tables, so add those tables too.</Body1>
            </div>
            <div className={styles.sidebar}>
                <section className={mergeClasses(styles.panel, styles.followHeight)} aria-label="Tables">
                    <SchemaTableList
                        entities={schema.entities}
                        selected={activeTable}
                        onSelect={builder.setActiveTable}
                        describe={(e) => `${e.fields.length} column(s)`}
                    />
                </section>
                <section className={styles.panel} aria-label="Columns">
                    <div className={styles.panelHeader}>
                        <Subtitle2 as="h2" className={styles.panelTitle}>
                            {entity?.displayName} columns
                        </Subtitle2>
                        <Badge appearance="filled" color="brand">
                            {entity?.fields.length ?? 0} of {supported.length}
                        </Badge>
                    </div>
                    <div className={styles.panelTools}>
                        <SearchBox
                            className={styles.grow}
                            placeholder="Search columns"
                            aria-label="Search columns"
                            appearance="filled-darker"
                            value={search}
                            onChange={(_, data) => setSearch(data.value)}
                        />
                        <Button disabled={!tableColumns} onClick={() => setAll(true)}>
                            Select all
                        </Button>
                        <Button disabled={!tableColumns} onClick={() => setAll(false)}>
                            Clear
                        </Button>
                    </div>
                    <div className={styles.panelBody}>
                        {!tableColumns || (activeTable && busyTables.has(activeTable)) ? (
                            <Spinner className={styles.empty} label="Reading columns…" />
                        ) : visible.length === 0 ? (
                            <SchemaEmptyState>No columns match.</SchemaEmptyState>
                        ) : (
                            visible.map((c) => {
                                const disabled = c.schemaType === null || c.isPrimaryId;
                                const row = (
                                    <div key={c.logicalName} className={styles.row}>
                                        <Checkbox
                                            checked={selected.has(c.logicalName)}
                                            disabled={disabled}
                                            onChange={(_, data) => toggle(c.logicalName, data.checked === true)}
                                            aria-label={c.displayName}
                                        />
                                        <span className={styles.rowMain}>
                                            {c.displayName}
                                            <span className={styles.secondary}>
                                                {c.logicalName} · {c.schemaType ?? c.attributeType}
                                                {c.lookupTargets.length > 0 ? ` → ${c.lookupTargets.join(', ')}` : ''}
                                            </span>
                                        </span>
                                        {c.isPrimaryId && (
                                            <Badge appearance="tint" color="brand" size="small">
                                                Primary key
                                            </Badge>
                                        )}
                                        {c.isPrimaryName && (
                                            <Badge appearance="tint" color="informative" size="small">
                                                Primary name
                                            </Badge>
                                        )}
                                        {c.unsupportedReason && (
                                            <Badge appearance="outline" color="informative" size="small">
                                                Not supported
                                            </Badge>
                                        )}
                                    </div>
                                );
                                return c.unsupportedReason ? (
                                    <Tooltip key={c.logicalName} content={c.unsupportedReason} relationship="description" withArrow positioning="before">
                                        {row}
                                    </Tooltip>
                                ) : (
                                    row
                                );
                            })
                        )}
                    </div>
                </section>
            </div>
        </>
    );
}
