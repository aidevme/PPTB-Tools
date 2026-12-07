/**
 * Opens PPTB's save dialog and writes an Excel workbook to the file the user picks.
 *
 * @param fileName - The suggested file name.
 * @param bytes - The .xlsx file bytes (from `buildXlsx`).
 * @returns The saved path, or `null` when the user cancelled the dialog.
 */
export async function saveWorkbook(fileName: string, bytes: Uint8Array): Promise<string | null> {
    return window.toolboxAPI.fileSystem.saveFile(fileName, bytes, [{ name: 'Excel workbook', extensions: ['xlsx'] }]);
}
