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
    Text,
    Tooltip,
    mergeClasses,
} from '@fluentui/react-components';
import { NEUTRAL_LANGUAGE_FILTER, recordLanguageLabel } from '../../core';
import { useSnippetRecordTableStyles } from '../../styles';
import { formatDate } from '../shared/format';
import type { ContentSnippet, SiteLanguage, SnippetRecordSortColumn } from '../../types';
import { SnippetTypeIcon } from '../shared/SnippetTypeIcon';
import { TruncatedText } from '../shared/TruncatedText';

/** Props for {@link SnippetRecordTable}. */
export interface SnippetRecordTableProps {
    /** The records to show (the current page), already filtered and sorted. */
    records: readonly ContentSnippet[];
    /** All site languages, for the language labels. */
    languages: readonly SiteLanguage[];
    /** The selected site's name, shown in the Website column. */
    siteName: string;
    /** The selected site's URL; when set, the Website column links to it (opening the site in a new window). */
    siteUrl?: string | null;
    sortColumn: SnippetRecordSortColumn;
    sortDirection: 'ascending' | 'descending';
    onSort: (column: SnippetRecordSortColumn) => void;
    /** The snippet name shown in the details panel; its records are highlighted. */
    selectedName: string | null;
    /** Opens the details panel of the record's snippet (row click, Enter). */
    onSelect: (record: ContentSnippet) => void;
    /** Opens the edit form of the record (the Name link). */
    onEdit: (record: ContentSnippet) => void;
    /** Filters the list to a language (the language link): a site language id or `NEUTRAL_LANGUAGE_FILTER`. */
    onFilterLanguage: (language: string) => void;
    /** Ids of the checked records, on any page. */
    checkedIds: ReadonlySet<string>;
    /** Checks or unchecks one record. */
    onToggleChecked: (id: string) => void;
    /** Checks (`true`) or unchecks (`false`) every record on the current page. */
    onToggleAllChecked: (ids: readonly string[], checked: boolean) => void;
}

const SORT_HINT = ' Click to sort; click again to reverse.';

/** Header tooltips, one per column. */
const HEADER_DESCRIPTIONS: Record<SnippetRecordSortColumn | 'website', string> = {
    name: `The snippet name (mspp_name) that Liquid templates use to look the snippet up. Every language version shares it, so a name appears once per language. Click a name to edit that record.${SORT_HINT}`,
    website: 'The Power Pages site the record belongs to (mspp_websiteid): the site selected above.',
    language: `The record's language (mspp_contentsnippetlanguageid). "All languages" records have no language and are used for every site language without a version of its own. Click a language to show only its records.${SORT_HINT}`,
    type: `Text or HTML (mspp_type). HTML snippets are rendered as markup on the site.${SORT_HINT}`,
    value: `The snippet's content (mspp_value), cut to one line; hover over a cut-off value to see it in full. HTML is shown as source.${SORT_HINT}`,
    createdOn: `When the record was created (mspp_createdon), in your local date format; hover to see the time.${SORT_HINT}`,
};

/**
 * The records view of the snippet list: one row per `mspp_contentsnippet` record, with Name, Website, Content Snippet
 * Language, Type, Value and Created On, like the Power Pages Management app. Every header sorts and has a tooltip; the Name link
 * opens the record's edit form, the Website link opens the site in a new window (when the site has a URL) and the
 * language link filters the list to that language. A checkbox column selects
 * records; Space on a focused row toggles it and Enter opens the details.
 */
export function SnippetRecordTable(props: SnippetRecordTableProps) {
    const {
        records,
        languages,
        siteName,
        siteUrl = null,
        sortColumn,
        sortDirection,
        onSort,
        selectedName,
        onSelect,
        onEdit,
        onFilterLanguage,
        checkedIds,
        onToggleChecked,
        onToggleAllChecked,
    } = props;
    const styles = useSnippetRecordTableStyles();
    const pageIds = records.map((record) => record.id);
    const checkedOnPage = pageIds.filter((id) => checkedIds.has(id)).length;
    const allChecked = checkedOnPage > 0 && checkedOnPage === pageIds.length ? true : checkedOnPage > 0 ? 'mixed' : false;
    const toggleAll = () => onToggleAllChecked(pageIds, allChecked !== true);

    const header = (column: SnippetRecordSortColumn, label: string, className?: string): ReactElement => (
        <Tooltip key={column} content={HEADER_DESCRIPTIONS[column]} relationship="description" withArrow>
            <TableHeaderCell
                className={mergeClasses(styles.headerCell, className)}
                button={{ className: styles.headerCell }}
                sortable
                sortDirection={sortColumn === column ? sortDirection : undefined}
                onClick={() => onSort(column)}
            >
                {label}
            </TableHeaderCell>
        </Tooltip>
    );
    const onRowKeyDown = (event: KeyboardEvent, record: ContentSnippet) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === 'Enter') {
            event.preventDefault();
            onSelect(record);
        } else if (event.key === ' ') {
            event.preventDefault();
            onToggleChecked(record.id);
        }
    };

    return (
        <div className={styles.wrapper}>
            <Table className={styles.table} size="small" sortable aria-label="Content snippet records">
                <TableHeader>
                    <TableRow>
                        <TableSelectionCell
                            className={styles.selectionCell}
                            checked={allChecked}
                            tabIndex={0}
                            checkboxIndicator={{ 'aria-label': 'Select every record on this page' }}
                            onClick={toggleAll}
                            onKeyDown={(event) => {
                                if (event.key === ' ' || event.key === 'Enter') {
                                    event.preventDefault();
                                    toggleAll();
                                }
                            }}
                        />
                        {header('name', 'Name', styles.nameColumn)}
                        <Tooltip content={HEADER_DESCRIPTIONS.website} relationship="description" withArrow>
                            <TableHeaderCell className={mergeClasses(styles.headerCell, styles.websiteColumn)}>Website</TableHeaderCell>
                        </Tooltip>
                        {header('language', 'Content Snippet Language', styles.languageColumn)}
                        {header('type', 'Type', styles.typeColumn)}
                        {header('value', 'Value')}
                        {header('createdOn', 'Created On', styles.createdColumn)}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {records.map((record) => {
                        const checked = checkedIds.has(record.id);
                        const languageText = recordLanguageLabel(languages, record.languageId);
                        return (
                            <TableRow
                                key={record.id}
                                className={mergeClasses(styles.row, (checked || record.name === selectedName) && styles.selectedRow)}
                                tabIndex={0}
                                aria-selected={checked}
                                onClick={() => onSelect(record)}
                                onKeyDown={(event) => onRowKeyDown(event, record)}
                            >
                                <TableSelectionCell
                                    className={styles.selectionCell}
                                    checked={checked}
                                    checkboxIndicator={{ 'aria-label': `Select ${record.name} (${languageText})` }}
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        onToggleChecked(record.id);
                                    }}
                                />
                                <TableCell>
                                    <div className={styles.nameCell}>
                                        <Link
                                            as="button"
                                            className={styles.link}
                                            onClick={(event) => {
                                                event.stopPropagation();
                                                onEdit(record);
                                            }}
                                        >
                                            {record.name}
                                        </Link>
                                        {!record.isActive && (
                                            <Badge appearance="tint" color="subtle" size="small">
                                                Inactive
                                            </Badge>
                                        )}
                                    </div>
                                </TableCell>
                                <TableCell>
                                    {siteUrl ? (
                                        <Tooltip content={`Open ${siteUrl} in a new window`} relationship="description">
                                            <Link
                                                href={siteUrl}
                                                target="_blank"
                                                rel="noreferrer"
                                                className={mergeClasses(styles.link, styles.truncate)}
                                                onClick={(event) => event.stopPropagation()}
                                            >
                                                {siteName}
                                            </Link>
                                        </Tooltip>
                                    ) : (
                                        <Text className={styles.truncate}>{siteName}</Text>
                                    )}
                                </TableCell>
                                <TableCell>
                                    <Link
                                        as="button"
                                        className={styles.link}
                                        onClick={(event) => {
                                            event.stopPropagation();
                                            onFilterLanguage(record.languageId ?? NEUTRAL_LANGUAGE_FILTER);
                                        }}
                                    >
                                        {languageText}
                                    </Link>
                                </TableCell>
                                <TableCell>
                                    <SnippetTypeIcon type={record.type} showLabel />
                                </TableCell>
                                <TableCell>
                                    {record.value ? (
                                        <TruncatedText text={record.value} />
                                    ) : (
                                        <Text className={mergeClasses(styles.truncate, styles.empty)}>(empty)</Text>
                                    )}
                                </TableCell>
                                <TableCell>
                                    <Text className={styles.truncate}>{formatDate(record.createdOn, true)}</Text>
                                </TableCell>
                            </TableRow>
                        );
                    })}
                </TableBody>
            </Table>
        </div>
    );
}
