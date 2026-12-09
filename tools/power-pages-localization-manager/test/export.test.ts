import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import {
    buildLanguageColumns,
    buildXlsx,
    columnLetters,
    EXCEL_CELL_MAX_LENGTH,
    exportDate,
    exportFileName,
    fitCellText,
    groupSnippets,
    recordExportRows,
    sheetName,
    statusExportRows,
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
        value: 'value',
        languageId: null,
        isActive: true,
        modifiedOn: null,
        createdOn: null,
        ...partial,
    };
}

describe('xlsx writer', () => {
    it('names columns like Excel', () => {
        expect([0, 25, 26, 51, 701, 702].map(columnLetters)).toEqual(['A', 'Z', 'AA', 'AZ', 'ZZ', 'AAA']);
    });

    it('makes worksheet names valid', () => {
        expect(sheetName(String.raw`a/b:c*d?e[f]g\h`)).toBe('a b c d e f g h');
        expect(sheetName('x'.repeat(40))).toHaveLength(31);
        expect(sheetName(' :: ')).toBe('Sheet1');
    });

    it("cuts text at Excel's cell limit", () => {
        expect(fitCellText('short')).toBe('short');
        const cut = fitCellText('x'.repeat(EXCEL_CELL_MAX_LENGTH + 10));
        expect(cut).toHaveLength(EXCEL_CELL_MAX_LENGTH);
        expect(cut.endsWith('…')).toBe(true);
    });

    it('writes a workbook package with a bold, frozen, filterable header and escaped text', () => {
        const files = unzipSync(
            buildXlsx('Content snippets', [
                ['Name', 'Value'],
                ['A & B', '<p>"hi"</p>\u0001'],
                ['n', 42],
                [null, ''],
            ]),
        );
        expect(Object.keys(files).sort()).toEqual([
            '[Content_Types].xml',
            '_rels/.rels',
            'xl/_rels/workbook.xml.rels',
            'xl/styles.xml',
            'xl/workbook.xml',
            'xl/worksheets/sheet1.xml',
        ]);
        expect(strFromU8(files['xl/workbook.xml'])).toContain('<sheet name="Content snippets" sheetId="1" r:id="rId1"/>');
        const sheet = strFromU8(files['xl/worksheets/sheet1.xml']);
        expect(sheet).toContain('<c r="A1" s="1" t="inlineStr"><is><t xml:space="preserve">Name</t></is></c>');
        expect(sheet).toContain('<t xml:space="preserve">A &amp; B</t>');
        expect(sheet).toContain('<t xml:space="preserve">&lt;p&gt;&quot;hi&quot;&lt;/p&gt;</t>');
        expect(sheet).toContain('<c r="B3"><v>42</v></c>');
        expect(sheet).toContain('<row r="4"></row>');
        expect(sheet).toContain('state="frozen"');
        expect(sheet).toContain('<autoFilter ref="A1:B4"/>');
    });
});

describe('snippet export rows', () => {
    const records = [
        snippet({
            id: '1',
            languageId: EN,
            value: 'Hello',
            displayName: 'Copyright',
            modifiedOn: '2026-11-01T10:00:00Z',
            createdOn: '2026-10-01T09:00:00Z',
        }),
        snippet({ id: '2', languageId: null, type: 'html', isActive: false }),
    ];

    it('exports the Records view columns', () => {
        const rows = recordExportRows(records, languages, 'Supplier Portal');
        expect(rows[0]).toEqual([
            'Name',
            'Display name',
            'Website',
            'Content Snippet Language',
            'Type',
            'Value',
            'Status',
            'Modified on',
            'Created on',
        ]);
        expect(rows[1]).toEqual([
            'Footer/Copyright',
            'Copyright',
            'Supplier Portal',
            'English',
            'Text',
            'Hello',
            'Active',
            exportDate('2026-11-01T10:00:00Z'),
            exportDate('2026-10-01T09:00:00Z'),
        ]);
        expect(rows[2].slice(3, 9)).toEqual(['All languages', 'HTML', 'value', 'Inactive', null, null]);
    });

    it('exports the Translation status view with one column per language', () => {
        const groups = groupSnippets([snippet({ id: '1', languageId: EN })], EN);
        const columns = buildLanguageColumns(
            [
                { lcid: 1033, code: 'en-US', name: 'English', isBase: true },
                { lcid: 1031, code: 'de-DE', name: 'German', isBase: false },
                { lcid: 1038, code: 'hu-HU', name: 'Hungarian', isBase: false },
            ],
            true,
            languages,
            EN,
        );
        const rows = statusExportRows(groups, columns);
        expect(rows[0]).toEqual(['Name', 'Display name', 'Type', 'All languages', 'en-US', 'de-DE', 'hu-HU', 'Modified on']);
        expect(rows[1].slice(3, 7)).toEqual([null, 'Translated', 'Missing', 'Not on site']);
    });

    it('formats dates and file names', () => {
        expect(exportDate(null)).toBeNull();
        expect(exportDate('not a date')).toBeNull();
        const now = new Date(2026, 11, 6, 9, 5);
        expect(exportFileName('Supplier: Portal/EU', 'records', now)).toBe('Supplier_ Portal_EU - content snippets - 2026-12-06.xlsx');
        expect(exportFileName('', 'status', now)).toBe('site - translation status - 2026-12-06.xlsx');
    });
});
