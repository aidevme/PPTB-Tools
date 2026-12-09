import { Toolbar, ToolbarButton, ToolbarDivider, Tooltip } from '@fluentui/react-components';
import { AddRegular, ArrowClockwiseRegular, ArrowImportRegular, DeleteRegular, TranslateRegular } from '@fluentui/react-icons';
import { FileTypeIcon } from '@fluentui/react-icons-file-type';
import { useContentSnippetToolbarStyles } from '../../../styles';

/** Props for {@link ContentSnippetToolbar}. */
export interface ContentSnippetToolbarProps {
    /** The number of records Delete would remove (the checked rows). */
    deleteCount: number;
    /** True while a write or a reload runs; disables the buttons. */
    busy: boolean;
    /** Opens the New snippet form. Only the Records view passes it; without it the New button isn't shown. */
    onNew?: () => void;
    /** Opens the delete confirmation for the checked rows. Only the Records view passes it; without it the Delete button isn't shown. */
    onDelete?: () => void;
    /** Reloads the site's content snippets. */
    onRefresh: () => void;
    /**
     * Opens the Translate dialog for the checked snippet, or the Translate multiple records dialog when several are
     * checked. Only the Translation status view passes it; without it the Translate button isn't shown.
     */
    onTranslate?: () => void;
    /** The number of checked rows; Translate is enabled when at least one is checked. */
    translateCount?: number;
    /**
     * Opens the Import dialog, where the user picks or drops an Excel workbook; the import is previewed and confirmed
     * before anything is written. Only the Records view passes it; without it the Import button isn't shown.
     */
    onImport?: () => void;
    /** The number of rows Export to Excel would write (the checked rows, or every row matching the filters). */
    exportCount: number;
    /** True when the export would write only the checked rows; changes the tooltip. */
    exportChecked: boolean;
    /** True while the export runs. */
    exporting: boolean;
    /** Exports the rows of the current view to an Excel workbook. Only the Records view passes it; without it the Export to Excel button isn't shown. */
    onExport?: () => void;
}

/**
 * The command bar above the content snippet list, like the one above a model-driven app view. The Records view shows
 * New, Delete (enabled when rows are checked), Refresh, Import and Export to Excel; the Translation status view shows
 * Refresh and Translate (enabled when at least one row is checked). Each optional button is shown only when its
 * callback is passed. Delete only opens a confirmation, Translate only opens the Translate dialog, which confirms
 * its write, and Import only opens the Import dialog; nothing is written from here. Export
 * writes only the file picked in the save dialog.
 */
export function ContentSnippetToolbar({
    deleteCount,
    busy,
    onNew,
    onDelete,
    onRefresh,
    onTranslate,
    translateCount = 0,
    onImport,
    exportCount,
    exportChecked,
    exporting,
    onExport,
}: ContentSnippetToolbarProps) {
    const styles = useContentSnippetToolbarStyles();
    const canDelete = deleteCount > 0 && !busy;
    const canTranslate = translateCount >= 1 && !busy;
    return (
        <Toolbar className={styles.root} aria-label="Content snippet commands" size="medium">
            {onNew && (
                <Tooltip content="Create a content snippet on the selected site." relationship="description" withArrow>
                    <ToolbarButton icon={<AddRegular />} disabled={busy} onClick={onNew}>
                        New
                    </ToolbarButton>
                </Tooltip>
            )}
            {onDelete && (
                <Tooltip
                    content={
                        deleteCount > 0
                            ? `Delete the ${deleteCount} checked record${deleteCount === 1 ? '' : 's'} from Dataverse. You confirm the list first.`
                            : 'Check rows in the list to delete them.'
                    }
                    relationship="description"
                    withArrow
                >
                    <ToolbarButton
                        icon={<DeleteRegular />}
                        disabled={!canDelete}
                        className={canDelete ? styles.danger : undefined}
                        onClick={onDelete}
                    >
                        {deleteCount > 0 ? `Delete (${deleteCount})` : 'Delete'}
                    </ToolbarButton>
                </Tooltip>
            )}
            {(onNew || onDelete) && <ToolbarDivider />}
            <Tooltip content="Reload the content snippets of the selected site." relationship="description" withArrow>
                <ToolbarButton icon={<ArrowClockwiseRegular />} disabled={busy} onClick={onRefresh}>
                    Refresh
                </ToolbarButton>
            </Tooltip>
            {(onTranslate || onImport || onExport) && <ToolbarDivider />}
            {onTranslate && (
                <>
                    <Tooltip
                        content={
                            translateCount === 0
                                ? 'Check one or more rows to translate them.'
                                : translateCount === 1
                                  ? 'Translate the checked snippet into another site language.'
                                  : `Translate the ${translateCount} checked snippets into other site languages.`
                        }
                        relationship="description"
                        withArrow
                    >
                        <ToolbarButton icon={<TranslateRegular />} disabled={!canTranslate} onClick={onTranslate}>
                            Translate
                        </ToolbarButton>
                    </Tooltip>
                    {(onImport || onExport) && <ToolbarDivider />}
                </>
            )}
            {onImport && (
                <Tooltip
                    content="Create and update content snippets from an Excel workbook in the Records view export format. You see the changes before anything is written."
                    relationship="description"
                    withArrow
                >
                    <ToolbarButton icon={<ArrowImportRegular />} disabled={busy} onClick={onImport}>
                        Import
                    </ToolbarButton>
                </Tooltip>
            )}
            {onExport && (
                <Tooltip
                    content={
                        exportCount === 0
                            ? 'No rows to export.'
                            : exportChecked
                              ? `Export the ${exportCount} checked row${exportCount === 1 ? '' : 's'} of this view to an Excel workbook.`
                              : `Export all ${exportCount} row${exportCount === 1 ? '' : 's'} matching the filters (every page) to an Excel workbook. Check rows to export only those.`
                    }
                    relationship="description"
                    withArrow
                >
                    <ToolbarButton
                        icon={<FileTypeIcon extension="xlsx" size={20} alt="" />}
                        disabled={busy || exporting || exportCount === 0}
                        onClick={onExport}
                    >
                        {exporting ? 'Exporting…' : 'Export to Excel'}
                    </ToolbarButton>
                </Tooltip>
            )}
        </Toolbar>
    );
}
