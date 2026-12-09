import { useMemo, useState } from 'react';
import {
    Badge,
    Button,
    Caption1,
    Card,
    CardHeader,
    MessageBar,
    MessageBarActions,
    MessageBarBody,
    Spinner,
    Subtitle1,
    Table,
    TableBody,
    TableCell,
    TableHeader,
    TableHeaderCell,
    TableRow,
    Text,
    ToggleButton,
    Tooltip,
} from '@fluentui/react-components';
import { ChevronDownRegular, ChevronUpRegular, GridRegular, LocalLanguageRegular, TableRegular } from '@fluentui/react-icons';
import { sortEnvironmentLanguages } from '../../core';
import type { EnvironmentLanguagesState } from '../../hooks';
import { useEnvironmentLanguagesCardStyles, useSectionCardStyles } from '../../styles';
import type { EnvironmentLanguageSortColumn, SortDirection } from '../../types';
import { LanguageFlag } from '../shared/LanguageFlag';
import { LanguageTile } from './LanguageTile';

const SORT_HINT = ' Click to sort; click again to reverse. Unresolved names and codes stay at the bottom.';

/** Header tooltips, one per column. */
const HEADER_DESCRIPTIONS: Record<EnvironmentLanguageSortColumn, string> = {
    name: `The language's name from the environment's language list (languagelocale). Base marks the environment's base language, chosen when the environment was created; it can't be changed. Before sorting, the base language is listed first.${SORT_HINT}`,
    code: `The culture code (language and region) of the language, for example en-us. Power Pages site languages use the same codes.${SORT_HINT}`,
    lcid: `The locale ID (LCID): the number Dataverse and Power Pages use to identify the language, for example 1033 for English - United States.${SORT_HINT}`,
};

/** Props for {@link EnvironmentLanguagesCard}. */
export interface EnvironmentLanguagesCardProps {
    /** State from `useEnvironmentLanguages`. */
    state: EnvironmentLanguagesState;
}

/**
 * Phase 1: lists the languages enabled in the connected environment, base language first (FR-01 to FR-10). Shown as
 * tiles by default; the Table view sorts by the Language, Code and LCID headers (clicking the sorted header again
 * reverses the direction), which have tooltips explaining each column.
 */
export function EnvironmentLanguagesCard({ state }: EnvironmentLanguagesCardProps) {
    const styles = useEnvironmentLanguagesCardStyles();
    const cardStyles = useSectionCardStyles();
    const [expanded, setExpanded] = useState(true);
    const [layout, setLayout] = useState<'tiles' | 'table'>('tiles');
    const [sortColumn, setSortColumn] = useState<EnvironmentLanguageSortColumn | null>(null);
    const [sortDirection, setSortDirection] = useState<SortDirection>('ascending');
    const { status, languages, warnings, error, reload } = state;
    const count = languages.length;
    // Until a header is clicked, keep the loaded order: base language first, then by name.
    const rows = useMemo(
        () => (sortColumn ? sortEnvironmentLanguages(languages, sortColumn, sortDirection) : languages),
        [languages, sortColumn, sortDirection],
    );

    const sortProps = (column: EnvironmentLanguageSortColumn) => ({
        className: styles.headerCell,
        button: { className: styles.headerCell },
        sortDirection: sortColumn === column ? sortDirection : undefined,
        onClick: () => {
            if (column === sortColumn) setSortDirection((direction) => (direction === 'ascending' ? 'descending' : 'ascending'));
            else {
                setSortColumn(column);
                setSortDirection('ascending');
            }
        },
    });

    return (
        <Card className={cardStyles.card}>
            <CardHeader
                image={
                    <span className={styles.headerIcon} aria-hidden="true">
                        <LocalLanguageRegular />
                    </span>
                }
                header={
                    <div className={styles.titleRow}>
                        <Subtitle1 as="h2">Environment languages</Subtitle1>
                        {status === 'loaded' && (
                            <Badge appearance="tint" color="brand" shape="rounded">
                                {count === 1 ? '1 enabled' : `${count} enabled`}
                            </Badge>
                        )}
                    </div>
                }
                description={<Caption1 className={styles.hint}>The languages enabled in the connected environment, by an administrator in the Power Platform admin center.</Caption1>}
                action={
                    <div className={styles.headerActions}>
                        {expanded && status === 'loaded' && count > 0 && (
                            <div className={styles.layoutSwitch} role="group" aria-label="Layout">
                                <Tooltip content="Tiles" relationship="label" withArrow>
                                    <ToggleButton
                                        appearance="subtle"
                                        size="small"
                                        icon={<GridRegular />}
                                        checked={layout === 'tiles'}
                                        onClick={() => setLayout('tiles')}
                                    />
                                </Tooltip>
                                <Tooltip content="Table (sortable)" relationship="label" withArrow>
                                    <ToggleButton
                                        appearance="subtle"
                                        size="small"
                                        icon={<TableRegular />}
                                        checked={layout === 'table'}
                                        onClick={() => setLayout('table')}
                                    />
                                </Tooltip>
                            </div>
                        )}
                        <Button
                            appearance="subtle"
                            icon={expanded ? <ChevronUpRegular /> : <ChevronDownRegular />}
                            aria-label={expanded ? 'Collapse environment languages' : 'Expand environment languages'}
                            aria-expanded={expanded}
                            onClick={() => setExpanded((value) => !value)}
                        />
                    </div>
                }
            />
            {expanded && (
                <div className={styles.body}>
                    {status === 'loading' && <Spinner size="small" label="Loading the environment languages…" />}
                    {status === 'error' && (
                        <MessageBar intent="error">
                            <MessageBarBody>{error}</MessageBarBody>
                            <MessageBarActions>
                                <Button onClick={reload}>Try again</Button>
                            </MessageBarActions>
                        </MessageBar>
                    )}
                    {warnings.map((warning) => (
                        <MessageBar key={warning} intent="warning">
                            <MessageBarBody>{warning}</MessageBarBody>
                        </MessageBar>
                    ))}
                    {status === 'loaded' && count > 0 && layout === 'tiles' && (
                        <div className={styles.grid} role="list" aria-label="Enabled languages">
                            {languages.map((language) => (
                                <LanguageTile key={language.lcid} language={language} />
                            ))}
                        </div>
                    )}
                    {status === 'loaded' && count > 0 && layout === 'table' && (
                        <Table size="small" sortable aria-label="Enabled languages">
                            <TableHeader>
                                <TableRow>
                                    <Tooltip content={HEADER_DESCRIPTIONS.name} relationship="description" withArrow>
                                        <TableHeaderCell {...sortProps('name')}>Language</TableHeaderCell>
                                    </Tooltip>
                                    <Tooltip content={HEADER_DESCRIPTIONS.code} relationship="description" withArrow>
                                        <TableHeaderCell {...sortProps('code')}>Code</TableHeaderCell>
                                    </Tooltip>
                                    <Tooltip content={HEADER_DESCRIPTIONS.lcid} relationship="description" withArrow>
                                        <TableHeaderCell {...sortProps('lcid')}>LCID</TableHeaderCell>
                                    </Tooltip>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {rows.map((language) => (
                                    <TableRow key={language.lcid}>
                                        <TableCell>
                                            <div className={styles.nameCell}>
                                                <LanguageFlag code={language.code} size={20} fallbackId={String(language.lcid)} />
                                                {language.name ? <Text>{language.name}</Text> : <Text className={styles.unknown}>Unknown language</Text>}
                                                {language.isBase && (
                                                    <Badge appearance="tint" color="brand">
                                                        Base
                                                    </Badge>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell>{language.code ?? '–'}</TableCell>
                                        <TableCell>{language.lcid}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                    {status === 'loaded' && count === 0 && (
                        <MessageBar intent="warning">
                            <MessageBarBody>The environment didn't report any enabled language.</MessageBarBody>
                        </MessageBar>
                    )}
                    {status === 'loaded' && count === 1 && (
                        <MessageBar intent="info">
                            <MessageBarBody>
                                Only the base language is enabled. Enable more languages in the Power Platform admin center to localize a site.
                            </MessageBarBody>
                        </MessageBar>
                    )}
                </div>
            )}
        </Card>
    );
}
