import { describe, expect, it } from 'vitest';
import { protectLiquid, restoreLiquid } from '../src/core';

describe('protectLiquid', () => {
    it('leaves values without Liquid unchanged', () => {
        expect(protectLiquid('Hello <b>there</b>', true)).toEqual({ text: 'Hello <b>there</b>', textType: 'html' });
        expect(protectLiquid('a < b', false)).toEqual({ text: 'a < b', textType: 'plain' });
    });

    it('wraps Liquid in HTML values', () => {
        expect(protectLiquid('<p>Hi {{ user.fullname }}</p>', true)).toEqual({
            text: '<p>Hi <span class="notranslate">{{ user.fullname }}</span></p>',
            textType: 'html',
        });
    });

    it('escapes plain text with Liquid and keeps its line breaks', () => {
        expect(protectLiquid('a < b\n{% if x > 1 %}yes{% endif %}', false)).toEqual({
            text: 'a &lt; b<br><span class="notranslate">{% if x &gt; 1 %}</span>yes<span class="notranslate">{% endif %}</span>',
            textType: 'html',
        });
    });
});

describe('restoreLiquid', () => {
    it('round-trips HTML and plain text', () => {
        for (const [value, isHtml] of [
            ['<p>Hi {{ user.fullname | default: "<friend>" }}</p>', true],
            ['a < b & c\n{% if x > 1 %}yes{% endif %}', false],
        ] as const) {
            expect(restoreLiquid(protectLiquid(value, isHtml).text, value, isHtml)).toBe(value);
        }
    });

    it('accepts the line breaks and quotes a translation service may return', () => {
        const original = 'Hello\n{{ name }}';
        expect(restoreLiquid("Bonjour<br/><span class='notranslate'>{{ name }}</span>", original, false)).toBe('Bonjour\n{{ name }}');
    });

    it('returns translations of values without Liquid as they are', () => {
        expect(restoreLiquid('Bonjour &amp; merci', 'Hello & thanks', false)).toBe('Bonjour &amp; merci');
    });
});
