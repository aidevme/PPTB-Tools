import type { ReactElement } from 'react';
import { Button, Dropdown, Option, Text, Tooltip } from '@fluentui/react-components';
import { ChevronDoubleLeftRegular, ChevronDoubleRightRegular, ChevronLeftRegular, ChevronRightRegular } from '@fluentui/react-icons';
import { PAGE_SIZES } from '../../core';
import { useSnippetTableFooterStyles } from '../../styles';

/** Props for {@link SnippetTableFooter}. */
export interface SnippetTableFooterProps {
    /** One-based position of the first row on the page; 0 when the list is empty. */
    start: number;
    /** One-based position of the last row on the page; 0 when the list is empty. */
    end: number;
    /** The number of rows after filtering. */
    total: number;
    /** What a row is, singular and plural, for example `['record', 'records']`. Defaults to snippet / snippets. */
    itemLabel?: readonly [string, string];
    /** The zero-based current page. */
    pageIndex: number;
    /** The number of pages. */
    pageCount: number;
    /** Rows per page. */
    pageSize: number;
    /** The number of checked rows, across all pages. */
    selectedCount: number;
    /** Moves to another page (zero-based). */
    onPageChange: (pageIndex: number) => void;
    /** Changes the rows per page. */
    onPageSizeChange: (pageSize: number) => void;
    /** Unchecks every row. */
    onClearSelection: () => void;
}

/**
 * The footer under the snippet list: which rows are shown, how many rows are checked, the rows-per-page choice,
 * and first / previous / next / last page buttons.
 */
export function SnippetTableFooter(props: SnippetTableFooterProps) {
    const { start, end, total, pageIndex, pageCount, pageSize, selectedCount, onPageChange, onPageSizeChange, onClearSelection } = props;
    const [singular, plural] = props.itemLabel ?? ['snippet', 'snippets'];
    const styles = useSnippetTableFooterStyles();
    const atFirst = pageIndex <= 0;
    const atLast = pageIndex >= pageCount - 1;

    const pageButton = (label: string, icon: ReactElement, target: number, disabled: boolean) => (
        <Tooltip content={label} relationship="label" withArrow>
            <Button appearance="subtle" size="small" icon={icon} disabled={disabled} onClick={() => onPageChange(target)} />
        </Tooltip>
    );

    return (
        <div className={styles.root} role="navigation" aria-label="Snippet list pages">
            <div className={styles.summary}>
                <Text aria-live="polite">
                    {total === 0 ? `No ${plural}` : `Showing ${start}–${end} of ${total} ${total === 1 ? singular : plural}`}
                </Text>
                {selectedCount > 0 && (
                    <>
                        <Text>·</Text>
                        <Text weight="semibold">{selectedCount} selected</Text>
                        <Button appearance="transparent" size="small" onClick={onClearSelection}>
                            Clear selection
                        </Button>
                    </>
                )}
            </div>
            <div className={styles.pager}>
                <div className={styles.pageSize}>
                    <Text id="snippet-page-size-label">Rows per page</Text>
                    <Dropdown
                        className={styles.pageSizeDropdown}
                        size="small"
                        aria-labelledby="snippet-page-size-label"
                        value={String(pageSize)}
                        selectedOptions={[String(pageSize)]}
                        onOptionSelect={(_e, data) => data.optionValue && onPageSizeChange(Number(data.optionValue))}
                    >
                        {PAGE_SIZES.map((size) => (
                            <Option key={size} value={String(size)}>
                                {String(size)}
                            </Option>
                        ))}
                    </Dropdown>
                </div>
                {pageButton('First page', <ChevronDoubleLeftRegular />, 0, atFirst)}
                {pageButton('Previous page', <ChevronLeftRegular />, pageIndex - 1, atFirst)}
                <Text className={styles.pageText}>
                    Page {pageIndex + 1} of {pageCount}
                </Text>
                {pageButton('Next page', <ChevronRightRegular />, pageIndex + 1, atLast)}
                {pageButton('Last page', <ChevronDoubleRightRegular />, pageCount - 1, atLast)}
            </div>
        </div>
    );
}
