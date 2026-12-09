import { strToU8, zipSync } from 'fflate';

/** A spreadsheet cell value; `null` leaves the cell empty. */
export type SheetCell = string | number | null;

/** Excel's limit on the characters in one cell; longer text is cut and ends with {@link TRUNCATION_MARK}. */
export const EXCEL_CELL_MAX_LENGTH = 32767;

/** Appended to text cut at {@link EXCEL_CELL_MAX_LENGTH}. */
export const TRUNCATION_MARK = '…';

// Characters XML 1.0 doesn't allow (control characters other than tab, line feed and carriage return).
const INVALID_XML_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g;

function escapeXml(text: string): string {
    return text
        .replace(INVALID_XML_CHARS, '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

/**
 * Cuts text to Excel's per-cell limit.
 *
 * @param text - The cell text.
 * @returns The text, or its first characters followed by {@link TRUNCATION_MARK}.
 */
export function fitCellText(text: string): string {
    return text.length <= EXCEL_CELL_MAX_LENGTH ? text : text.slice(0, EXCEL_CELL_MAX_LENGTH - TRUNCATION_MARK.length) + TRUNCATION_MARK;
}

/**
 * Converts a zero-based column index to its letters (`0` is `A`, `26` is `AA`).
 *
 * @param index - The zero-based column index.
 * @returns The column letters.
 */
export function columnLetters(index: number): string {
    let letters = '';
    for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
        letters = String.fromCharCode(65 + ((n - 1) % 26)) + letters;
    }
    return letters;
}

/**
 * Turns a name into a valid worksheet name: no `[]:*?/\`, at most 31 characters, never empty.
 *
 * @param name - The wanted name.
 * @returns A name Excel accepts.
 */
export function sheetName(name: string): string {
    const cleaned = name.replace(/[[\]:*?/\\]/g, ' ').replace(/^'+|'+$/g, '').trim().slice(0, 31).trim();
    return cleaned || 'Sheet1';
}

function cellXml(value: SheetCell, ref: string, header: boolean): string {
    if (value === null || value === '') return '';
    const style = header ? ' s="1"' : '';
    if (typeof value === 'number') return Number.isFinite(value) ? `<c r="${ref}"${style}><v>${value}</v></c>` : '';
    return `<c r="${ref}"${style} t="inlineStr"><is><t xml:space="preserve">${escapeXml(fitCellText(value))}</t></is></c>`;
}

// Column widths in characters, from the longest line in each column (first 200 rows), between 8 and 60.
function columnWidths(rows: readonly (readonly SheetCell[])[]): number[] {
    const widths: number[] = [];
    for (const row of rows.slice(0, 200)) {
        row.forEach((value, index) => {
            const longest = value === null ? 0 : Math.max(...String(value).slice(0, 500).split('\n').map((line) => line.length));
            widths[index] = Math.max(widths[index] ?? 0, longest);
        });
    }
    return widths.map((width) => Math.min(60, Math.max(8, width + 2)));
}

function worksheetXml(rows: readonly (readonly SheetCell[])[]): string {
    const columnCount = Math.max(1, ...rows.map((row) => row.length));
    const lastRef = `${columnLetters(columnCount - 1)}${Math.max(1, rows.length)}`;
    const cols = columnWidths(rows)
        .map((width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`)
        .join('');
    const body = rows
        .map((row, rowIndex) => {
            const cells = row.map((value, columnIndex) => cellXml(value, `${columnLetters(columnIndex)}${rowIndex + 1}`, rowIndex === 0)).join('');
            return `<row r="${rowIndex + 1}">${cells}</row>`;
        })
        .join('');
    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
        '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
        (cols ? `<cols>${cols}</cols>` : '') +
        `<sheetData>${body}</sheetData>` +
        (rows.length > 0 ? `<autoFilter ref="A1:${lastRef}"/>` : '') +
        '</worksheet>'
    );
}

const CONTENT_TYPES =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
    '</Types>';

const ROOT_RELS =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
    '</Relationships>';

const WORKBOOK_RELS =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
    '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
    '</Relationships>';

// Style 0: default. Style 1: bold, for the header row.
const STYLES =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
    '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
    '</styleSheet>';

function workbookXml(name: string): string {
    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
        `<sheets><sheet name="${escapeXml(sheetName(name))}" sheetId="1" r:id="rId1"/></sheets>` +
        '</workbook>'
    );
}

/**
 * Builds an Excel workbook (.xlsx) with one worksheet. The first row is the header: bold, frozen and filterable.
 * Text is written as inline strings, numbers as numbers; text longer than Excel's cell limit is cut
 * ({@link fitCellText}).
 *
 * @param name - The worksheet name (made valid with {@link sheetName}).
 * @param rows - The header row, then the data rows.
 * @returns The .xlsx file bytes.
 */
export function buildXlsx(name: string, rows: readonly (readonly SheetCell[])[]): Uint8Array {
    return zipSync(
        {
            '[Content_Types].xml': strToU8(CONTENT_TYPES),
            '_rels/.rels': strToU8(ROOT_RELS),
            'xl/workbook.xml': strToU8(workbookXml(name)),
            'xl/_rels/workbook.xml.rels': strToU8(WORKBOOK_RELS),
            'xl/styles.xml': strToU8(STYLES),
            'xl/worksheets/sheet1.xml': strToU8(worksheetXml(rows)),
        },
        { level: 6 },
    );
}
