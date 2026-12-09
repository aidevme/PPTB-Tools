import { html as beautifyHtml } from 'js-beautify';

/** Spaces per indentation level in the formatted view. */
export const HTML_FORMAT_INDENT = 2;

// Liquid block tags ({% if %}, {% endif %}, ...) and HTML comments: each goes on its own line before beautifying,
// because js-beautify keeps everything next to text (which Liquid is, to it) on one line.
const OWN_LINE = /\s*({%-?[\s\S]*?-?%}|<!--[\s\S]*?-->)\s*/g;

/**
 * Beautifies snippet HTML for reading: one element per line, nested elements indented, and the CSS and JavaScript in
 * `<style>` and `<script>` blocks formatted too. Liquid tags (`{% %}`, `{{ }}`) are kept as they are; block tags and
 * HTML comments get a line of their own. Only for display: the stored value is never changed.
 *
 * @param source - The snippet HTML.
 * @returns The formatted HTML, or `source` unchanged when it's empty or can't be formatted.
 */
export function formatHtml(source: string): string {
    if (!source.trim()) return source;
    try {
        const separated = source.replace(OWN_LINE, '\n$1\n').replace(/\n{2,}/g, '\n');
        return beautifyHtml(separated, {
            indent_size: HTML_FORMAT_INDENT,
            indent_inner_html: true,
            wrap_line_length: 0,
            max_preserve_newlines: 1,
            end_with_newline: false,
            // Liquid uses the same delimiters as Django templates.
            templating: ['django'],
        });
    } catch {
        return source;
    }
}
