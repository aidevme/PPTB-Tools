import { Badge, Body1, Checkbox, Spinner, Subtitle2, Tooltip, mergeClasses } from '@fluentui/react-components';
import { BranchForkRegular } from '@fluentui/react-icons';
import type { SchemaBuilder } from '../../hooks';
import { useSchemaStepStyles } from '../../styles';
import { SchemaEmptyState } from './SchemaEmptyState';
import { SchemaTableList } from './SchemaTableList';

/** Props for {@link SchemaRelationshipsStep}. */
export interface SchemaRelationshipsStepProps {
    builder: SchemaBuilder;
}

/**
 * The Relationships step, the CMT's "Show the relationships of the selected entity": choose a schema table, then the
 * many-to-many relationships whose associations are exported with it. A relationship to a table that isn't in the
 * schema is marked, because its associations only import when the target already has those records.
 */
export function SchemaRelationshipsStep({ builder }: SchemaRelationshipsStepProps) {
    const styles = useSchemaStepStyles();
    const { schema, activeTable, manyToMany, busyTables } = builder;
    if (schema.entities.length === 0) return <SchemaEmptyState>Add tables in the Tables step first.</SchemaEmptyState>;

    const entity = schema.entities.find((e) => e.name === activeTable);
    const relationships = activeTable ? manyToMany.get(activeTable) : undefined;
    const included = new Set(entity?.relationships.map((r) => r.name) ?? []);
    const inSchema = new Set(schema.entities.map((e) => e.name));

    return (
        <>
            <div className={styles.intro}>
                <Body1 className={styles.lead}>Many-to-many relationships export the associations between records, for example which users are in which teams.</Body1>
            </div>
            <div className={styles.sidebar}>
                <section className={mergeClasses(styles.panel, styles.followHeight)} aria-label="Tables">
                    <SchemaTableList
                        entities={schema.entities}
                        selected={activeTable}
                        onSelect={builder.setActiveTable}
                        describe={(e) => `${e.relationships.length} relationship(s)`}
                    />
                </section>
                <section className={styles.panel} aria-label="Relationships">
                    <div className={styles.panelHeader}>
                        <Subtitle2 as="h2" className={styles.panelTitle}>
                            {entity?.displayName} relationships
                        </Subtitle2>
                        <Badge appearance="filled" color="brand">
                            {included.size}
                        </Badge>
                    </div>
                    <div className={styles.panelBody}>
                        {!relationships || (activeTable && busyTables.has(activeTable)) ? (
                            <Spinner className={styles.empty} label="Reading relationships…" />
                        ) : relationships.length === 0 ? (
                            <SchemaEmptyState icon={<BranchForkRegular />}>{entity?.displayName} has no many-to-many relationships.</SchemaEmptyState>
                        ) : (
                            relationships.map((r) => {
                                const target = r.entity1 === activeTable ? r.entity2 : r.entity1;
                                return (
                                    <div key={r.schemaName} className={styles.row}>
                                        <Checkbox
                                            checked={included.has(r.schemaName)}
                                            onChange={(_, data) => entity && builder.setRelationship(entity.name, r, data.checked === true)}
                                            aria-label={r.schemaName}
                                        />
                                        <span className={styles.rowMain}>
                                            {r.schemaName}
                                            <span className={styles.secondary}>
                                                {activeTable} ↔ {target} · through {r.intersectEntity}
                                            </span>
                                        </span>
                                        {r.entity1 === r.entity2 && (
                                            <Badge appearance="tint" color="informative" size="small">
                                                Reflexive
                                            </Badge>
                                        )}
                                        {!inSchema.has(target) && (
                                            <Tooltip content={`${target} isn’t in the schema: associations import only when the target has those records.`} relationship="description" withArrow>
                                                <Badge appearance="tint" color="warning" size="small">
                                                    {target} not in schema
                                                </Badge>
                                            </Tooltip>
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>
                </section>
            </div>
        </>
    );
}
