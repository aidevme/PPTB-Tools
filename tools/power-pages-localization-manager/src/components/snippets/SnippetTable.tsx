import type { KeyboardEvent, ReactElement } from 'react';
import {
    Badge,
    Link,
    Table,
    TableBody,
    TableCell,
    TableHeader,
    TableHeaderCell,
    TableRow,
    TableSelectionCell,
    Tooltip,
    mergeClasses,
} from '@fluentui/react-components';
import { languageStatus, neutralStatus, siteLanguageLabel } from '../../core';
import {
    SNIPPET_TABLE_DATE_WIDTH,
    SNIPPET_TABLE_NAME_MIN_WIDTH,
    SNIPPET_TABLE_NARROW_WIDTH,
    SNIPPET_TABLE_NOT_PROVISIONED_WIDTH,
    SNIPPET_TABLE_SELECTION_WIDTH,
    useSnippetTableStyles,
} from '../../styles';
import type { LanguageColumn, SnippetGroup, SnippetSortColumn } from '../../types';
import { formatDate } from '../shared/format';
import { SnippetTypeIcon } from '../shared/SnippetTypeIcon';
import { StatusBadge } from '../shared/StatusBadge';
import { languageColumnDescription } from './languageColumnText';

/** Props for {@link SnippetTable}. */
export interface SnippetTableProps {
    /** The groups to show, already filtered and sorted. */
    groups: readonly SnippetGroup[];
    /**
     * One status column each: every environment language and every active site language, from
     * `buildLanguageColumns`. Columns for languages the site doesn't use show a "Language not provisioned" badge.
     */
    languageColumns: readonly LanguageColumn[];
    sortColumn: SnippetSortColumn;
    sortDirection: 'ascending' | 'descending';
    onSort: (column: SnippetSortColumn) => void;
    /** The group shown in the detail panel. */
    selectedName: string | null;
    /** Opens the snippet's translation status record page (a click or Enter on the row). */
    onSelect: (group: SnippetGroup) => void;
    /** Opens the translate view from a Missing cell, with that language preselected (FR-60). */
    onTranslate: (group: SnippetGroup, languageId: string) => void;
    /** Names of the checked snippets, on any page. */
    checkedNames: ReadonlySet<string>;
    /** Checks or unchecks one snippet. */
    onToggleChecked: (name: string) => void;
    /** Checks (`true`) or unchecks (`false`) every snippet on the current page. */
    onToggleAllChecked: (names: readonly string[], checked: boolean) => void;
}

const SORT_HINT = ' Click to sort; click again to reverse.';

/** Header tooltips of the fixed columns. */
const HEADER_DESCRIPTIONS = {
    name: `The snippet name (mspp_name) that Liquid templates use to look the snippet up. Click it to open the details panel. Every language version of a snippet shares this name.${SORT_HINT}`,
    type: `Text or HTML: the type of the site's default-language version, or of the "All languages" version when there's none. HTML snippets are rendered as markup on the site.${SORT_HINT}`,
    all: 'The "All languages" version: a record with no language, used for every site language that has no version of its own. Translated means an active one exists, Inactive that only an inactive one does, and a dash that there is none.',
    modified: `When any language version of the snippet was last changed.${SORT_HINT}`,
} as const;

/**
 * The snippet list: one row per snippet name, one status column per language (FR-31 to FR-33, FR-37). Every header
 * has a tooltip explaining the column; the language columns cover every environment language, and the ones the site
 * doesn't use are dimmed. A checkbox column selects rows: the header checkbox covers the rows of the current page,
 * and Space on a focused row toggles it (Enter opens the details).
 */
export function SnippetTable(props: SnippetTableProps) {
    const {
        groups,
        languageColumns,
        sortColumn,
        sortDirection,
        onSort,
        selectedName,
        onSelect,
        onTranslate,
        checkedNames,
        onToggleChecked,
        onToggleAllChecked,
    } = props;
    const styles = useSnippetTableStyles();
    // Type and All, plus one column per site language; languages the site doesn't use get a wider column for their
    // badge, and Modified one for a date and time.
    const notProvisionedColumns = languageColumns.filter((column) => !column.siteLanguage).length;
    const narrowColumns = 2 + languageColumns.length - notProvisionedColumns;
    const minWidth =
        SNIPPET_TABLE_SELECTION_WIDTH +
        SNIPPET_TABLE_NAME_MIN_WIDTH +
        SNIPPET_TABLE_DATE_WIDTH +
        narrowColumns * SNIPPET_TABLE_NARROW_WIDTH +
        notProvisionedColumns * SNIPPET_TABLE_NOT_PROVISIONED_WIDTH;
    const pageNames = groups.map((group) => group.name);
    const checkedOnPage = pageNames.filter((name) => checkedNames.has(name)).length;
    const allChecked = checkedOnPage > 0 && checkedOnPage === pageNames.length ? true : checkedOnPage > 0 ? 'mixed' : false;
    const toggleAll = () => onToggleAllChecked(pageNames, allChecked !== true);
    const header = (description: string, cell: ReactElement) => (
        <Tooltip content={description} relationship="description" withArrow>
            {cell}
        </Tooltip>
    );
    const headerProps = (className: string) => ({
        className: mergeClasses(styles.headerCell, className),
        button: { className: styles.headerCell },
    });
    const sortProps = (column: SnippetSortColumn) => ({
        sortable: true,
        sortDirection: sortColumn === column ? sortDirection : undefined,
        onClick: () => onSort(column),
    });
    const onRowKeyDown = (event: KeyboardEvent, group: SnippetGroup) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === 'Enter') {
            event.preventDefault();
            onSelect(group);
        } else if (event.key === ' ') {
            event.preventDefault();
            onToggleChecked(group.name);
        }
    };

    return (
        <div className={styles.wrapper}>
            <Table className={styles.table} style={{ minWidth }} size="small" sortable aria-label="Content snippets">
                <TableHeader>
                    <TableRow>
                        <TableSelectionCell
                            className={styles.selectionCell}
                            checked={allChecked}
                            tabIndex={0}
                            checkboxIndicator={{ 'aria-label': 'Select every snippet on this page' }}
                            onClick={toggleAll}
                            onKeyDown={(event) => {
                                if (event.key === ' ' || event.key === 'Enter') {
                                    event.preventDefault();
                                    toggleAll();
                                }
                            }}
                        />
                        {header(
                            HEADER_DESCRIPTIONS.name,
                            <TableHeaderCell {...headerProps(styles.nameColumn)} {...sortProps('name')}>
                                Name
                            </TableHeaderCell>,
                        )}
                        {header(
                            HEADER_DESCRIPTIONS.type,
                            <TableHeaderCell {...headerProps(styles.narrowColumn)} {...sortProps('type')}>
                                Type
                            </TableHeaderCell>,
                        )}
                        {header(HEADER_DESCRIPTIONS.all, <TableHeaderCell {...headerProps(styles.narrowColumn)}>All</TableHeaderCell>)}
                        {languageColumns.map((column) => (
                            <Tooltip key={column.key} content={languageColumnDescription(column)} relationship="description" withArrow>
                                <TableHeaderCell
                                    {...headerProps(
                                        column.siteLanguage
                                            ? styles.narrowColumn
                                            : mergeClasses(styles.notProvisionedColumn, column.state === 'notOnSite' && styles.notOnSite),
                                    )}
                                    aria-label={`${column.name} (${column.code})`}
                                >
                                    {column.code}
                                </TableHeaderCell>
                            </Tooltip>
                        ))}
                        {header(
                            HEADER_DESCRIPTIONS.modified,
                            <TableHeaderCell {...headerProps(styles.dateColumn)} {...sortProps('modifiedOn')}>
                                Modified
                            </TableHeaderCell>,
                        )}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {groups.map((group) => (
                        <TableRow
                            key={group.name}
                            className={mergeClasses(styles.row, (group.name === selectedName || checkedNames.has(group.name)) && styles.selectedRow)}
                            tabIndex={0}
                            aria-selected={checkedNames.has(group.name)}
                            onClick={() => onSelect(group)}
                            onKeyDown={(event) => onRowKeyDown(event, group)}
                        >
                            <TableSelectionCell
                                className={styles.selectionCell}
                                checked={checkedNames.has(group.name)}
                                checkboxIndicator={{ 'aria-label': `Select ${group.name}` }}
                                onClick={(event) => {
                                    event.stopPropagation();
                                    onToggleChecked(group.name);
                                }}
                            />
                            <TableCell>
                                <div className={styles.nameCell}>
                                    {/* A link like the Records table's; here it opens the details panel, as the row does. */}
                                    <Link
                                        as="button"
                                        className={styles.link}
                                        onClick={(event) => {
                                            event.stopPropagation();
                                            onSelect(group);
                                        }}
                                    >
                                        {group.name}
                                    </Link>
                                </div>
                            </TableCell>
                            <TableCell>
                                <SnippetTypeIcon type={group.type} showLabel />
                            </TableCell>
                            <TableCell>
                                <StatusBadge status={neutralStatus(group)} />
                            </TableCell>
                            {languageColumns.map((column) => {
                                const language = column.siteLanguage;
                                if (!language) {
                                    return (
                                        <TableCell key={column.key}>
                                            <Tooltip
                                                content={`${column.name} isn't added to this site, so snippets can't have a version in it. Add it as a site language in Power Pages to translate into it.`}
                                                relationship="description"
                                            >
                                                <Badge className={styles.notProvisionedBadge} appearance="tint" size="medium">
                                                    Language not provisioned
                                                </Badge>
                                            </Tooltip>
                                        </TableCell>
                                    );
                                }
                                const status = languageStatus(group, language.id);
                                const canTranslate = status === 'missing' || status === 'fallback';
                                return (
                                    <TableCell
                                        key={column.key}
                                        onClick={
                                            canTranslate
                                                ? (event) => {
                                                      event.stopPropagation();
                                                      onTranslate(group, language.id);
                                                  }
                                                : undefined
                                        }
                                        title={canTranslate ? `Translate into ${siteLanguageLabel(language)}` : undefined}
                                    >
                                        <StatusBadge status={status} />
                                    </TableCell>
                                );
                            })}
                            <TableCell>{formatDate(group.modifiedOn, true)}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
