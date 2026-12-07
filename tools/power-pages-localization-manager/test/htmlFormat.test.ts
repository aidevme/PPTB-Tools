import { describe, expect, it } from 'vitest';
import { formatHtml } from '../src/core';

describe('formatHtml', () => {
    it('puts nested elements on their own indented lines', () => {
        expect(formatHtml('<div><p>Hi</p><p>There</p></div>')).toBe('<div>\n  <p>Hi</p>\n  <p>There</p>\n</div>');
    });

    it('formats the CSS in a style block', () => {
        const out = formatHtml('<style>#content .nav{display:none;margin:0}</style>');
        expect(out).toContain('#content .nav {');
        expect(out).toContain('display: none;');
    });

    it('keeps Liquid tags intact', () => {
        const out = formatHtml('<div>{% if user %}<p>{{ user.fullname }}</p>{% endif %}</div>');
        expect(out).toContain('{% if user %}');
        expect(out).toContain('{{ user.fullname }}');
        expect(out).toContain('{% endif %}');
    });

    it('puts Liquid block tags and comments on their own lines', () => {
        expect(formatHtml('<div><h2>{{ title }}</h2>{% if user %}<p>Hi</p>{% endif %}<!-- footer --></div>')).toBe(
            '<div>\n  <h2>{{ title }}</h2>\n  {% if user %}\n  <p>Hi</p>\n  {% endif %}\n  <!-- footer -->\n</div>',
        );
    });

    it('returns empty or blank input unchanged', () => {
        expect(formatHtml('')).toBe('');
        expect(formatHtml('   ')).toBe('   ');
    });
});
