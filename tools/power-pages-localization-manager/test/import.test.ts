import { strToU8, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import {
    buildXlsx,
    EXCEL_CELL_MAX_LENGTH,
    fitCellText,
    importLanguageId,
    planImport,
    readXlsx,
    recordExportRows,
    XlsxReadError,
    type SheetCell,
} from '../src/core';
import type { ContentSnippet, SiteLanguage } from '../src/types';

const EN = 'aaaaaaaa-0000-0000-0000-000000000001';
const DE = 'aaaaaaaa-0000-0000-0000-000000000002';
const languages: SiteLanguage[] = [
    { id: EN, lcid: 1033, code: 'en-US', displayName: 'English', isActive: true },
    { id: DE, lcid: 1031, code: 'de-DE', displayName: 'German', isActive: true },
];

function snippet(partial: Partial<ContentSnippet>): ContentSnippet {
    return {
        id: 'id',
        name: 'Footer/Copyright',
        displayName: null,
        type: 'text',
        value: '© Contoso',
        languageId: EN,
        isActive: true,
        modifiedOn: '2026-12-01T10:00:00Z',
        createdOn: '2026-11-01T10:00:00Z',
        ...partial,
    };
}

const HEADER: SheetCell[] = ['Name', 'Display name', 'Website', 'Content Snippet Language', 'Type', 'Value'];

function plan(rows: SheetCell[][], snippets: ContentSnippet[] = []) {
    const result = planImport([HEADER, ...rows], snippets, languages, 'Portal');
    if (!result.ok) throw new Error(result.error);
    return result.plan;
}

describe('readXlsx', () => {
    it('reads back what buildXlsx writes', () => {
        const rows: SheetCell[][] = [
            ['Name', 'Value'],
            ['A & B <x>', 'line 1\nline 2'],
            ['Number', 42],
            [null, 'second column only'],
        ];
        expect(readXlsx(buildXlsx('Sheet', rows))).toEqual([
            ['Name', 'Value'],
            ['A & B <x>', 'line 1\nline 2'],
            ['Number', 42],
            [null, 'second column only'],
        ]);
    });

    it('reads shared strings, rich text, booleans and gaps as Excel saves them', () => {
        const ns = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
        const bytes = zipSync({
            'xl/workbook.xml': strToU8(
                `<workbook ${ns} xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Data" sheetId="1" r:id="rId7"/></sheets></workbook>`,
            ),
            'xl/_rels/workbook.xml.rels': strToU8(
                '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId7" Type="worksheet" Target="/xl/worksheets/data.xml"/></Relationships>',
            ),
            'xl/sharedStrings.xml': strToU8(
                `<sst ${ns}><si><t>Name</t></si><si><r><t>Hel</t></r><r><rPr><b/></rPr><t xml:space="preserve">lo_x000D_ </t></r><rPh><t>x</t></rPh></si></sst>`,
            ),
            'xl/worksheets/data.xml': strToU8(
                `<worksheet ${ns}><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c></row><row r="3"><c r="A3" t="s"><v>1</v></c><c r="C3" t="b"><v>1</v></c><c r="D3"><v>1.5</v></c><c r="E3"/></row></sheetData></worksheet>`,
            ),
        });
        expect(readXlsx(bytes)).toEqual([['Name'], [], ['Hello\r ', null, 'TRUE', 1.5, null]]);
    });

    it('rejects a file that is not a workbook', () => {
        expect(() => readXlsx(strToU8('not a zip'))).toThrow(XlsxReadError);
        expect(() => readXlsx(zipSync({ 'a.txt': strToU8('a') }))).toThrow(XlsxReadError);
    });
});

describe('importLanguageId', () => {
    it('matches All languages, display name, culture code and LCID, ignoring case', () => {
        expect(importLanguageId('all languages', languages)).toBeNull();
        expect(importLanguageId('German', languages)).toBe(DE);
        expect(importLanguageId('EN-us', languages)).toBe(EN);
        expect(importLanguageId('1031', languages)).toBe(DE);
        expect(importLanguageId('French', languages)).toBeUndefined();
    });
});

describe('planImport', () => {
    it('round-trips an unchanged Records export without writes', () => {
        const snippets = [snippet({ id: '1' }), snippet({ id: '2', languageId: DE, value: '© Contoso DE', type: 'html', displayName: 'Copyright' })];
        const rows = readXlsx(buildXlsx('Content snippets', recordExportRows(snippets, languages, 'Portal')));
        const result = planImport(rows, snippets, languages, 'Portal');
        expect(result).toEqual({ ok: true, plan: { items: [], unchanged: 2, issues: [], rowCount: 2 } });
    });

    it('updates the changed columns of the matching record and creates missing ones', () => {
        const existing = snippet({ id: '1' });
        const result = plan(
            [
                ['Footer/Copyright', 'Copyright', 'Portal', 'English', 'Text', '© Contoso 2026'],
                ['Footer/Copyright', '', 'Portal', 'de-DE', '', '© Contoso'],
                ['Header/Title', '', '', 'All languages', 'html', '<b>Hi</b>'],
            ],
            [existing],
        );
        expect(result.issues).toEqual([]);
        expect(result.items).toHaveLength(3);
        const [update, createDe, createNeutral] = result.items;
        expect(update.kind).toBe('update');
        if (update.kind === 'update') {
            expect(update.original).toBe(existing);
            expect(update.changes.map((change) => change.field)).toEqual(['displayName', 'value']);
        }
        expect(createDe).toMatchObject({ kind: 'create', row: 3, draft: { name: 'Footer/Copyright', languageId: DE, type: 'text', displayName: '' } });
        expect(createNeutral).toMatchObject({ kind: 'create', row: 4, draft: { languageId: null, type: 'html', value: '<b>Hi</b>' } });
    });

    it('keeps the display name and type when their columns are missing', () => {
        const existing = snippet({ id: '1', displayName: 'Kept', type: 'html' });
        const result = planImport(
            [
                ['name', 'content snippet language', 'value'],
                ['Footer/Copyright', 'English', 'New value'],
            ],
            [existing],
            languages,
            'Portal',
        );
        expect(result.ok && result.plan.items[0].kind === 'update' && result.plan.items[0].changes.map((change) => change.field)).toEqual(['value']);
    });

    it('skips rows it cannot import, with the reason', () => {
        const result = plan(
            [
                ['A', '', 'Other site', 'English', 'Text', 'x'],
                ['B', '', 'Portal', '', 'Text', 'x'],
                ['C', '', 'Portal', 'French', 'Text', 'x'],
                ['D', '', 'Portal', 'English', 'Markdown', 'x'],
                ['E', '', 'Portal', 'English', 'Text', fitCellText('x'.repeat(EXCEL_CELL_MAX_LENGTH + 10))],
                ['F', '', 'Portal', 'English', 'Text', 'x'],
                ['F', '', 'Portal', 'en-US', 'Text', 'y'],
                ['', '', 'Portal', 'English', 'Text', 'x'],
                ['Dup', '', 'Portal', 'English', 'Text', 'x'],
                [null, null, null, null, null, null],
            ],
            [snippet({ id: '1', name: 'Dup' }), snippet({ id: '2', name: 'Dup' })],
        );
        expect(result.rowCount).toBe(9);
        expect(result.items.map((item) => item.draft.name)).toEqual(['F']);
        expect(result.issues.map((issue) => issue.row)).toEqual([2, 3, 4, 5, 6, 8, 9, 10]);
        expect(result.issues[0].message).toContain("site 'Other site'");
        expect(result.issues[5].message).toBe('Row 7 has the same name and language.');
        expect(result.issues[6].message).toContain('Name:');
        expect(result.issues[7].message).toContain('2 records');
    });

    it('rejects a workbook without the required columns', () => {
        const result = planImport([['Name', 'Display name', 'Type', 'All languages', 'en-US']], [], languages, 'Portal');
        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.error).toContain("'Content Snippet Language', 'Value'");
        expect(planImport([], [], languages, 'Portal')).toEqual({ ok: false, error: 'The worksheet is empty.' });
    });
});
