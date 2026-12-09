import { useMemo, useState } from 'react';
import { Checkbox, Field, Link, Radio, RadioGroup } from '@fluentui/react-components';
import { hasPublisherPrefix } from '../../core';
import type { SchemaBuilder } from '../../hooks';
import { useSchemaTableSourcePickerStyles } from '../../styles';
import { SearchableMultiSelect } from '../shared/SearchableMultiSelect';

/** Props for {@link SchemaTableSourcePicker}. */
export interface SchemaTableSourcePickerProps {
    builder: SchemaBuilder;
    /** The saved setting **Show only solution(s) that contain table(s)**: where the filter checkbox starts. */
    onlySolutionsWithTables: boolean;
}

/**
 * Where the Tables step takes its tables from: **By Solution** (recommended, the default) or **By Publisher**. The
 * chosen one shows a multi-select dropdown under it, which filters its options to those starting with the typed text
 * once it has three characters; the step lists tables only once at least one solution or
 * publisher is selected. Every solution is offered by name; **Show only solutions that contain tables** hides the ones
 * without tables, except those already selected. It starts as the Settings panel's **Show only solution(s) that
 * contain table(s)** (off by default), and changing it here lasts for this visit only. A publisher's tables are the ones
 * whose name starts with its customization prefix. The solutions and publishers come from `useSolutions` and
 * `usePublishers` (through the builder); when reading them fails, the dropdown says so with **Try again**.
 */
export function SchemaTableSourcePicker({ builder, onlySolutionsWithTables: onlyWithTablesDefault }: SchemaTableSourcePickerProps) {
    const styles = useSchemaTableSourcePickerStyles();
    const { tableSource, solutions, solutionIds, publishers, publisherIds, tables } = builder;

    // Only publishers that have at least one table are offered.
    const publisherOptions = useMemo(
        () => publishers.data.filter((p) => tables.data.some((t) => hasPublisherPrefix(t.logicalName, p.prefix))),
        [publishers.data, tables.data],
    );
    // The Settings panel sets where the filter starts; the checkbox here changes it for this visit only.
    const [onlyWithTablesChoice, setOnlyWithTables] = useState<boolean | null>(null);
    const onlyWithTables = onlyWithTablesChoice ?? onlyWithTablesDefault;
    // When the tables couldn't be counted (tableCount null), the filter can't apply.
    const counted = solutions.data.some((s) => s.tableCount !== null);
    const solutionOptions = useMemo(
        () => (onlyWithTables && counted ? solutions.data.filter((s) => s.tableCount !== 0 || solutionIds.includes(s.id)) : solutions.data),
        [onlyWithTables, counted, solutions.data, solutionIds],
    );

    return (
        <div className={styles.root}>
            <RadioGroup
                aria-label="Choose tables"
                value={tableSource}
                onChange={(_, data) => builder.setTableSource(data.value === 'publisher' ? 'publisher' : 'solution')}
            >
                <Radio value="publisher" label="By Publisher" />
                {tableSource === 'publisher' && (
                    <Field
                        className={styles.choice}
                        hint={`Select one or more publishers. ${publisherIds.length} selected.`}
                        validationState={publishers.error ? 'error' : 'none'}
                        validationMessage={
                            publishers.error ? (
                                <>
                                    Couldn’t read the publishers: {publishers.error}{' '}
                                    <Link as="button" inline onClick={publishers.reload}>
                                        Try again
                                    </Link>
                                </>
                            ) : undefined
                        }
                    >
                        <SearchableMultiSelect
                            ariaLabel="Publishers"
                            appearance="filled-darker"
                            className={styles.dropdown}
                            placeholder="Select publishers..."
                            disabled={publishers.loading || tables.loading}
                            options={publisherOptions.map((p) => ({ value: p.id, text: `${p.friendlyName} (${p.prefix}_)` }))}
                            selected={publisherIds}
                            onSelectedChange={builder.setPublisherIds}
                        />
                    </Field>
                )}
                <Radio value="solution" label="By Solution (Recommended)" />
                {tableSource === 'solution' && (
                    <div className={styles.choice}>
                        <Field
                            hint={`Select one or more solutions. ${solutionIds.length} selected.`}
                            validationState={solutions.error ? 'error' : 'none'}
                            validationMessage={
                                solutions.error ? (
                                    <>
                                        Couldn’t read the solutions: {solutions.error}{' '}
                                        <Link as="button" inline onClick={solutions.reload}>
                                            Try again
                                        </Link>
                                    </>
                                ) : undefined
                            }
                        >
                            <SearchableMultiSelect
                                ariaLabel="Solutions"
                                appearance="filled-darker"
                                className={styles.dropdown}
                                placeholder="Select solutions..."
                                disabled={solutions.loading}
                                options={solutionOptions.map((s) => ({ value: s.id, text: s.friendlyName }))}
                                selected={solutionIds}
                                onSelectedChange={builder.setSolutionIds}
                            />
                        </Field>
                        <Checkbox
                            className={styles.filter}
                            label="Show only solutions that contain tables"
                            checked={onlyWithTables && counted}
                            disabled={solutions.loading || !counted}
                            onChange={(_, data) => setOnlyWithTables(data.checked === true)}
                        />
                    </div>
                )}
            </RadioGroup>
        </div>
    );
}
