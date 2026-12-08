import { describe, expect, it } from 'vitest';
import { formatXml, tokenizeXml } from '../src/core';

describe('formatXml', () => {
    it('puts each element on its own line, indented by depth', () => {
        const xml = '<fetch><entity name="account"><filter type="and"><condition attribute="statecode"   operator="eq" value="0"/></filter></entity></fetch>';
        expect(formatXml(xml)).toBe(
            [
                '<fetch>',
                '  <entity name="account">',
                '    <filter type="and">',
                '      <condition attribute="statecode" operator="eq" value="0" />',
                '    </filter>',
                '  </entity>',
                '</fetch>',
            ].join('\n'),
        );
    });

    it('keeps text-only elements, comments and quoted values as they are', () => {
        const xml = '<fetch><!-- active only --><entity name="x"><condition attribute="a" operator="in"><value>1  2</value></condition><condition attribute="b" operator="eq" value="a  b" /></entity></fetch>';
        expect(formatXml(xml)).toBe(
            [
                '<fetch>',
                '  <!-- active only -->',
                '  <entity name="x">',
                '    <condition attribute="a" operator="in">',
                '      <value>1  2</value>',
                '    </condition>',
                '    <condition attribute="b" operator="eq" value="a  b" />',
                '  </entity>',
                '</fetch>',
            ].join('\n'),
        );
    });

    it('is stable, and leaves unbalanced or empty input unchanged', () => {
        const once = formatXml('<fetch><entity name="x"/></fetch>');
        expect(formatXml(once)).toBe(once);
        expect(formatXml('<fetch><entity name="x">')).toBe('<fetch><entity name="x">');
        expect(formatXml('<fetch></entity>')).toBe('<fetch></entity>');
        expect(formatXml('')).toBe('');
    });
});

describe('tokenizeXml', () => {
    it('covers the whole input, also while typing', () => {
        for (const xml of ['<fetch><entity name="a">x</entity></fetch>', '<fetch><entity name="a', '<!-- open', '<a b=\'1\' c/>', 'text <']) {
            expect(tokenizeXml(xml).map((t) => t.text).join('')).toBe(xml);
        }
    });

    it('marks tag names, attributes, values and comments', () => {
        expect(tokenizeXml('<a b="1"/><!--c-->')).toEqual([
            { type: 'punctuation', text: '<' },
            { type: 'tagName', text: 'a' },
            { type: 'whitespace', text: ' ' },
            { type: 'attributeName', text: 'b' },
            { type: 'punctuation', text: '=' },
            { type: 'attributeValue', text: '"1"' },
            { type: 'punctuation', text: '/>' },
            { type: 'comment', text: '<!--c-->' },
        ]);
    });
});
