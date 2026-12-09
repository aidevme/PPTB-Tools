import { useState } from 'react';
import { Badge, Body1, Checkbox, Field, Label, Subtitle2, Switch, Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow, mergeClasses } from '@fluentui/react-components';
import { checkFetchXml, formatXml } from '../../core';
import type { SchemaBuilder } from '../../hooks';
import { useSchemaStepStyles } from '../../styles';
import { FetchXmlEditor } from '../fetchxmleditor/FetchXmlEditor';
import { SchemaEmptyState } from './SchemaEmptyState';
import { SchemaTableList } from './SchemaTableList';

/** Props for {@link SchemaImportSettingsStep}. */
export interface SchemaImportSettingsStepProps {
    builder: SchemaBuilder;
}

/**
 * The Import settings step, the CMT's **Configure Import Settings**: whether plug-ins are bypassed (for all tables or
 * per table), each table's compare columns for matching records in the target (a table with one row per column), and
 * an optional FetchXML filter that limits the exported records, edited in a {@link FetchXmlEditor} (shown formatted).
 */
export function SchemaImportSettingsStep({ builder }: SchemaImportSettingsStepProps) {
    const styles = useSchemaStepStyles();
    const { schema, activeTable } = builder;
    const entity = schema.entities.find((e) => e.name === activeTable);
    // The saved filter is shown formatted (FetchXML ignores the whitespace between elements).
    const [filterDraft, setFilterDraft] = useState(formatXml(entity?.filter ?? ''));
    const [draftTable, setDraftTable] = useState(entity?.name);

    // Show the selected table's filter when the table changes (state adjusted while rendering, as React recommends).
    if (draftTable !== entity?.name) {
        setDraftTable(entity?.name);
        setFilterDraft(formatXml(entity?.filter ?? ''));
    }

    if (schema.entities.length === 0 || !entity) return <SchemaEmptyState>Add tables in the Tables step first.</SchemaEmptyState>;

    const allBypassed = schema.entities.every((e) => e.disablePlugins);
    const someBypassed = schema.entities.some((e) => e.disablePlugins);
    const compare = new Set(entity.fields.filter((f) => f.updateCompare).map((f) => f.name));
    const filterProblem = filterDraft.trim() ? checkFetchXml(filterDraft, entity.name) : null;
    const compareCount = (name: string) => schema.entities.find((e) => e.name === name)?.fields.filter((f) => f.updateCompare).length ?? 0;

    const toggleCompare = (name: string, on: boolean) => {
        const next = new Set(compare);
        if (on) next.add(name);
        else next.delete(name);
        builder.setCompare(entity.name, next);
    };

    return (
        <>
            <div className={styles.intro}>
                <Body1 className={styles.lead}>These settings are saved in the schema and used when the data is exported and imported.</Body1>
            </div>
            <section className={styles.panel} aria-label="All tables">
                <div className={styles.panelContent}>
                    <Switch
                        checked={allBypassed}
                        onChange={(_, data) => builder.setAllDisablePlugins(data.checked)}
                        label="Bypass plug-ins on all tables during import"
                    />
                    {someBypassed && !allBypassed && (
                        <Body1 className={styles.secondary}>Plug-ins are bypassed on some tables. Turn this on to bypass them on all.</Body1>
                    )}
                </div>
            </section>
            <div className={styles.sidebar}>
                <section className={mergeClasses(styles.panel, styles.followHeight)} aria-label="Tables">
                    <SchemaTableList
                        entities={schema.entities}
                        selected={activeTable}
                        onSelect={builder.setActiveTable}
                        describe={(e) => `${compareCount(e.name)} compare column(s)${e.disablePlugins ? ' · plug-ins bypassed' : ''}`}
                    />
                </section>
                <section className={styles.panel} aria-label={`${entity.displayName} import settings`}>
                    <div className={styles.panelHeader}>
                        <Subtitle2 as="h2" className={styles.panelTitle}>
                            {entity.displayName}
                        </Subtitle2>
                        {entity.disablePlugins && (
                            <Badge appearance="tint" color="warning">
                                Plug-ins bypassed
                            </Badge>
                        )}
                    </div>
                    <div className={styles.panelContent}>
                        <Switch
                            checked={entity.disablePlugins}
                            onChange={(_, data) => builder.setDisablePlugins(entity.name, data.checked)}
                            label={`Bypass plug-ins while ${entity.displayName} is imported`}
                        />
                        <div className={styles.compare}>
                            <Label weight="semibold" id="compare-columns-label">
                                Compare columns
                            </Label>
                            <Body1 className={styles.secondary}>
                                The import updates a target record when these columns match; with none, records are matched by their ID.
                            </Body1>
                            <div className={styles.tableWrap}>
                                <Table size="small" aria-labelledby="compare-columns-label">
                                    <TableHeader>
                                        <TableRow>
                                            <TableHeaderCell className={styles.checkCell}>Compare</TableHeaderCell>
                                            <TableHeaderCell>Column</TableHeaderCell>
                                            <TableHeaderCell>Logical name</TableHeaderCell>
                                            <TableHeaderCell>Type</TableHeaderCell>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {entity.fields
                                            .filter((f) => !f.primaryKey)
                                            .map((f) => (
                                                <TableRow key={f.name}>
                                                    <TableCell className={styles.checkCell}>
                                                        <Checkbox
                                                            checked={f.updateCompare}
                                                            onChange={(_, data) => toggleCompare(f.name, data.checked === true)}
                                                            aria-label={`Compare on ${f.displayName}`}
                                                        />
                                                    </TableCell>
                                                    <TableCell>{f.displayName}</TableCell>
                                                    <TableCell className={styles.secondary}>{f.name}</TableCell>
                                                    <TableCell className={styles.secondary}>{f.type}</TableCell>
                                                </TableRow>
                                            ))}
                                    </TableBody>
                                </Table>
                            </div>
                        </div>
                        <Field
                            label="Export filter (FetchXML)"
                            hint="Optional: export only the records this FetchXML returns. Leave empty to export every record."
                            validationState={filterProblem ? 'error' : 'none'}
                            validationMessage={filterProblem ?? undefined}
                        >
                            {(fieldProps) => (
                                <FetchXmlEditor
                                    ariaLabel={`Export filter (FetchXML) for ${entity.displayName}`}
                                    describedBy={fieldProps['aria-describedby']}
                                    invalid={Boolean(filterProblem)}
                                    rows={8}
                                    value={filterDraft}
                                    placeholder={`<fetch>
  <entity name="${entity.name}">
    <filter>…</filter>
  </entity>
</fetch>`}
                                    onChange={setFilterDraft}
                                    onCommit={(value) => {
                                        // Only a real edit is saved: the formatted copy of the saved filter isn't a change.
                                        if (value !== formatXml(entity.filter ?? '')) builder.setFilter(entity.name, value);
                                    }}
                                />
                            )}
                        </Field>
                    </div>
                </section>
            </div>
        </>
    );
}
