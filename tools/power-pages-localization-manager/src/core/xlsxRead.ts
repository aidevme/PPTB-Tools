import { strFromU8, unzipSync } from 'fflate';
import type { SheetCell } from './xlsx';

/** Thrown by {@link readXlsx} when the bytes aren't an Excel workbook it can read. */
export class XlsxReadError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'XlsxReadError';
    }
}

// An optional namespace prefix (`x:row`), which strict or generated workbooks sometimes use.
const NS = '(?:[A-Za-z_][\\w.-]*:)?';

/** Decodes XML entities and the `_xHHHH_` escapes OOXML uses for characters XML can't hold. */
function decodeText(text: string): string {
    return text
        .replace(/&(#x[0-9a-fA-F]+|#\d+|lt|gt|quot|apos|amp);/g, (_match, entity: string) => {
            if (entity[0] === '#') {
                const code = entity[1] === 'x' ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
                return Number.isFinite(code) ? String.fromCodePoint(code) : '';
            }
            return { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' }[entity] ?? '';
        })
        .replace(/_x([0-9a-fA-F]{4})_/g, (_match, hex: string) => String.fromCharCode(parseInt(hex, 16)));
}

/** Reads the attributes of an opening tag into a map keyed by local name (without prefix). */
function attributes(tag: string): Record<string, string> {
    const result: Record<string, string> = {};
    for (const match of tag.matchAll(/([\w.:-]+)\s*=\s*("([^"]*)"|'([^']*)')/g)) {
        const local = match[1].includes(':') ? match[1].slice(match[1].indexOf(':') + 1) : match[1];
        // Keep `r:id` reachable as `id`, but don't let it override a plain `id`.
        if (!(local in result) || !match[1].includes(':')) result[local] = decodeText(match[3] ?? match[4] ?? '');
    }
    return result;
}

/** The text of a string item (`<si>` or `<is>`): every `<t>` run, skipping phonetic runs (`<rPh>`). */
function stringItemText(xml: string): string {
    const withoutPhonetic = xml.replace(new RegExp(`<${NS}rPh\\b[\\s\\S]*?</${NS}rPh>`, 'g'), '');
    let text = '';
    for (const match of withoutPhonetic.matchAll(new RegExp(`<${NS}t\\b[^>]*?(?:/>|>([\\s\\S]*?)</${NS}t>)`, 'g'))) {
        text += decodeText(match[1] ?? '');
    }
    return text;
}

/** Converts column letters (`A`, `AA`) to a zero-based index. */
function columnIndex(letters: string): number {
    let index = 0;
    for (const letter of letters.toUpperCase()) index = index * 26 + (letter.charCodeAt(0) - 64);
    return index - 1;
}

function readPart(files: Record<string, Uint8Array>, path: string): string | null {
    const bytes = files[path];
    return bytes ? strFromU8(bytes) : null;
}

/** Resolves a relationship target against the folder of the part that declares it. */
function resolveTarget(baseFolder: string, target: string): string {
    if (target.startsWith('/')) return target.slice(1);
    const parts = baseFolder ? baseFolder.split('/') : [];
    for (const segment of target.split('/')) {
        if (segment === '..') parts.pop();
        else if (segment !== '.' && segment !== '') parts.push(segment);
    }
    return parts.join('/');
}

/** Finds the path of the workbook's first worksheet. */
function firstSheetPath(files: Record<string, Uint8Array>): string {
    const workbook = readPart(files, 'xl/workbook.xml');
    if (workbook === null) throw new XlsxReadError("The file isn't an Excel workbook (.xlsx).");
    const sheetTag = new RegExp(`<${NS}sheet\\b[^>]*>`).exec(workbook)?.[0];
    if (!sheetTag) throw new XlsxReadError('The workbook has no worksheet.');
    const relationshipId = attributes(sheetTag).id;
    const rels = readPart(files, 'xl/_rels/workbook.xml.rels') ?? '';
    for (const match of rels.matchAll(new RegExp(`<${NS}Relationship\\b[^>]*>`, 'g'))) {
        const relationship = attributes(match[0]);
        if (relationship.Id === relationshipId && relationship.Target) return resolveTarget('xl', relationship.Target);
    }
    // Fall back to the conventional name when the relationship can't be followed.
    if (files['xl/worksheets/sheet1.xml']) return 'xl/worksheets/sheet1.xml';
    throw new XlsxReadError("The workbook's first worksheet couldn't be found.");
}

function sharedStrings(files: Record<string, Uint8Array>): string[] {
    const xml = readPart(files, 'xl/sharedStrings.xml');
    if (xml === null) return [];
    return [...xml.matchAll(new RegExp(`<${NS}si\\b[^>]*?(?:/>|>([\\s\\S]*?)</${NS}si>)`, 'g'))].map((match) => stringItemText(match[1] ?? ''));
}

/**
 * Reads the first worksheet of an Excel workbook (.xlsx): what `buildXlsx` writes, and what Excel saves after the
 * file was edited (shared strings, inline strings, numbers, booleans, formula results). Dates come back as Excel's
 * serial numbers; formatting is ignored.
 *
 * @param bytes - The .xlsx file bytes.
 * @returns The rows, indexed by worksheet row (index 0 is row 1); missing rows are empty and missing cells `null`.
 * @throws {@link XlsxReadError} when the file isn't a workbook or has no worksheet.
 */
export function readXlsx(bytes: Uint8Array): SheetCell[][] {
    let files: Record<string, Uint8Array>;
    try {
        files = unzipSync(bytes);
    } catch {
        throw new XlsxReadError("The file isn't an Excel workbook (.xlsx).");
    }
    const sheet = readPart(files, firstSheetPath(files));
    if (sheet === null) throw new XlsxReadError("The workbook's first worksheet couldn't be read.");
    const strings = sharedStrings(files);

    const rows: SheetCell[][] = [];
    let nextRow = 0;
    for (const rowMatch of sheet.matchAll(new RegExp(`<${NS}row\\b([^>]*?)(?:/>|>([\\s\\S]*?)</${NS}row>)`, 'g'))) {
        const rowNumber = Number(attributes(rowMatch[1]).r);
        const rowIndex = Number.isInteger(rowNumber) && rowNumber > 0 ? rowNumber - 1 : nextRow;
        nextRow = rowIndex + 1;
        const cells: SheetCell[] = [];
        let nextColumn = 0;
        for (const cellMatch of (rowMatch[2] ?? '').matchAll(new RegExp(`<${NS}c\\b([^>]*?)(?:/>|>([\\s\\S]*?)</${NS}c>)`, 'g'))) {
            const cell = attributes(cellMatch[1]);
            const letters = /^[A-Za-z]+/.exec(cell.r ?? '')?.[0];
            const column = letters ? columnIndex(letters) : nextColumn;
            nextColumn = column + 1;
            const inner = cellMatch[2] ?? '';
            const raw = new RegExp(`<${NS}v\\b[^>]*>([\\s\\S]*?)</${NS}v>`).exec(inner)?.[1];
            let value: SheetCell = null;
            switch (cell.t) {
                case 'inlineStr': {
                    const inline = new RegExp(`<${NS}is\\b[^>]*>([\\s\\S]*?)</${NS}is>`).exec(inner)?.[1];
                    value = inline === undefined ? null : stringItemText(inline);
                    break;
                }
                case 's':
                    value = raw === undefined ? null : (strings[Number(raw)] ?? null);
                    break;
                case 'b':
                    value = raw === undefined ? null : raw.trim() === '1' ? 'TRUE' : 'FALSE';
                    break;
                case 'str':
                case 'e':
                    value = raw === undefined ? null : decodeText(raw);
                    break;
                default: {
                    if (raw === undefined) break;
                    const number = Number(raw);
                    value = raw.trim() !== '' && Number.isFinite(number) ? number : decodeText(raw);
                }
            }
            while (cells.length < column) cells.push(null);
            cells[column] = value;
        }
        while (rows.length < rowIndex) rows.push([]);
        rows[rowIndex] = cells;
    }
    return rows;
}
