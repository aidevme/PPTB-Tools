import { useCallback, useState } from 'react';
import { buildXlsx, type SheetCell } from '../core';
import { notify, saveWorkbook } from '../services';

/** State and action returned by {@link useExcelExport}. */
export interface ExcelExportState {
    /** True while the workbook is built and the save dialog is open. */
    exporting: boolean;
    /**
     * Builds an .xlsx workbook from the rows and saves it where the user picks in PPTB's save dialog. Shows a success
     * notification with the saved path, nothing when the user cancels, and an error notification on failure.
     *
     * @param fileName - The suggested file name.
     * @param sheet - The worksheet name.
     * @param rows - The header row, then the data rows.
     * @param itemLabel - What a data row is, for the notification (for example `records`).
     */
    exportRows: (fileName: string, sheet: string, rows: readonly (readonly SheetCell[])[], itemLabel: string) => Promise<void>;
}

/**
 * Exports rows to an Excel workbook through PPTB's save dialog. Writes only the file the user picks; nothing in
 * Dataverse changes.
 *
 * @returns The export state and action.
 */
export function useExcelExport(): ExcelExportState {
    const [exporting, setExporting] = useState(false);

    const exportRows = useCallback(async (fileName: string, sheet: string, rows: readonly (readonly SheetCell[])[], itemLabel: string) => {
        setExporting(true);
        try {
            const path = await saveWorkbook(fileName, buildXlsx(sheet, rows));
            if (path) notify('success', 'Exported to Excel', `${rows.length - 1} ${itemLabel} saved to ${path}`);
        } catch (error) {
            console.error('Error exporting to Excel:', error);
            notify('error', 'Export failed', error instanceof Error && error.message ? error.message : 'The Excel file could not be saved.');
        } finally {
            setExporting(false);
        }
    }, []);

    return { exporting, exportRows };
}
