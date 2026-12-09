/** A workbook the user picked or dropped for import. */
export interface PickedWorkbook {
    /** The full path of the file, or `null` for a dropped file (the browser doesn't expose its path). */
    path: string | null;
    /** The file name, for the preview. */
    fileName: string;
    /** The file bytes. */
    bytes: Uint8Array;
}

/**
 * Opens PPTB's file dialog for an Excel workbook and reads the file the user picks. Only reads; nothing is written.
 *
 * @returns The picked workbook, or `null` when the user cancelled the dialog.
 */
export async function pickWorkbook(): Promise<PickedWorkbook | null> {
    const path = await window.toolboxAPI.fileSystem.selectPath({
        type: 'file',
        title: 'Import content snippets',
        buttonLabel: 'Import',
        filters: [{ name: 'Excel workbook', extensions: ['xlsx'] }],
    });
    if (!path) return null;
    // readBinary returns a Node Buffer, which reaches the tool over IPC as a Uint8Array (or its ArrayBuffer).
    const data: unknown = await window.toolboxAPI.fileSystem.readBinary(path);
    const bytes =
        data instanceof Uint8Array
            ? data
            : data instanceof ArrayBuffer
              ? new Uint8Array(data)
              : ArrayBuffer.isView(data)
                ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
                : null;
    if (!bytes) throw new Error("The file couldn't be read.");
    return { path, fileName: path.split(/[\\/]/).pop() || path, bytes };
}

/**
 * Reads a workbook the user dropped on the import dialog. Only reads; nothing is written.
 *
 * @param file - The dropped file.
 * @returns The workbook.
 * @throws When the file isn't an .xlsx file.
 */
export async function readDroppedWorkbook(file: File): Promise<PickedWorkbook> {
    if (!/\.xlsx$/i.test(file.name)) throw new Error(`'${file.name}' isn't an Excel workbook (.xlsx).`);
    return { path: null, fileName: file.name, bytes: new Uint8Array(await file.arrayBuffer()) };
}
