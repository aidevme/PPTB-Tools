import { useCallback, useState } from 'react';
import { planImport, readXlsx, type ImportPlan } from '../core';
import { pickWorkbook, readDroppedWorkbook, type PickedWorkbook } from '../services';
import type { ContentSnippet, Site, SiteLanguage } from '../types';

/** An import plan with the file it came from, shown in the import preview. */
export interface ImportPreview {
    /** The name of the imported file. */
    fileName: string;
    /** What the file would change. */
    plan: ImportPlan;
}

/** State and actions returned by {@link useExcelImport}. */
export interface ExcelImportState {
    /** True while the Import dialog, where the user picks or drops the workbook, is open. */
    fileDialogOpen: boolean;
    /** True while PPTB's file dialog is open or the workbook is read. */
    reading: boolean;
    /** Why the last picked or dropped file can't be imported, shown in the Import dialog; `null` when there's no error. */
    error: string | null;
    /** The plan of the picked workbook, or `null` when no preview is open. */
    preview: ImportPreview | null;
    /** Opens the Import dialog. */
    open: () => void;
    /** Closes the Import dialog without importing. */
    cancel: () => void;
    /**
     * Opens PPTB's file dialog and plans the import of the picked workbook. Nothing happens when the user cancels the
     * file dialog.
     */
    browse: () => Promise<void>;
    /**
     * Plans the import of a workbook dropped on the Import dialog.
     *
     * @param file - The dropped file.
     */
    loadFile: (file: File) => Promise<void>;
    /** Closes the preview. */
    close: () => void;
}

/**
 * Reads an Excel workbook for import and plans what it would change on the selected site. The Import dialog takes the
 * workbook (picked in PPTB's file dialog or dropped on it); once the file is read and in the Records view's export
 * format, the dialog closes and the preview opens. A file that can't be imported keeps the dialog open with the
 * reason. Only reads: the writes run from the preview, after the user confirms (`useSnippetActions().importSnippets`).
 *
 * @param site - The selected site.
 * @param snippets - Every snippet record of the site, to match the rows against.
 * @param languages - All site languages, to match the language cells against.
 * @returns The import state and actions.
 */
export function useExcelImport(site: Site | null, snippets: readonly ContentSnippet[], languages: readonly SiteLanguage[]): ExcelImportState {
    const [fileDialogOpen, setFileDialogOpen] = useState(false);
    const [reading, setReading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [preview, setPreview] = useState<ImportPreview | null>(null);

    // Reads the workbook from `read` (null when the user cancelled) and opens its preview, or shows why it can't be imported.
    const load = useCallback(
        async (read: () => Promise<PickedWorkbook | null>) => {
            if (!site) return;
            setReading(true);
            setError(null);
            try {
                const file = await read();
                if (!file) return;
                const result = planImport(readXlsx(file.bytes), snippets, languages, site.name);
                if (!result.ok) {
                    setError(result.error);
                    return;
                }
                setFileDialogOpen(false);
                setPreview({ fileName: file.fileName, plan: result.plan });
            } catch (caught) {
                console.error('Error reading the import workbook:', caught);
                setError(caught instanceof Error && caught.message ? caught.message : "The file couldn't be read.");
            } finally {
                setReading(false);
            }
        },
        [site, snippets, languages],
    );

    const open = useCallback(() => {
        setError(null);
        setFileDialogOpen(true);
    }, []);
    const cancel = useCallback(() => setFileDialogOpen(false), []);
    const browse = useCallback(() => load(pickWorkbook), [load]);
    const loadFile = useCallback((file: File) => load(() => readDroppedWorkbook(file)), [load]);
    const close = useCallback(() => setPreview(null), []);

    return { fileDialogOpen, reading, error, preview, open, cancel, browse, loadFile, close };
}
