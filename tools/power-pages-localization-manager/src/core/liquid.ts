/** Liquid output (`{{ … }}`) and tags (`{% … %}`). */
const LIQUID = /\{\{[\s\S]*?\}\}|\{%[\s\S]*?%\}/g;
/** The wrapper {@link protectLiquid} puts around Liquid, as machine translation services return it. */
const NO_TRANSLATE = /<span\s+class=["']notranslate["']\s*>([\s\S]*?)<\/span>/gi;
const LINE_BREAK = /<br\s*\/?>/gi;

/** A snippet value prepared for machine translation by {@link protectLiquid}. */
export interface ProtectedText {
    /** The text to send. */
    text: string;
    /** The text type to send it as: `html` when the value is HTML or contains Liquid. */
    textType: 'plain' | 'html';
}

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unescapeHtml = (text: string) =>
    text
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, '&');

/**
 * Prepares a snippet value for machine translation so its Liquid (`{{ user.fullname }}`, `{% if %}`) stays as it is:
 * each Liquid block is wrapped in `<span class="notranslate">`, which translation services leave untranslated, and
 * the value is sent as HTML. Plain text with Liquid is HTML-escaped first, its line breaks sent as `<br>`.
 *
 * @param value - The snippet value.
 * @param isHtml - Whether the value is HTML (the snippet type is HTML).
 * @returns The text to send and its type; undo it on the result with {@link restoreLiquid}.
 */
export function protectLiquid(value: string, isHtml: boolean): ProtectedText {
    const hasLiquid = value.search(LIQUID) >= 0;
    if (!hasLiquid) return { text: value, textType: isHtml ? 'html' : 'plain' };
    const wrap = (liquid: string) => `<span class="notranslate">${escapeHtml(liquid)}</span>`;
    if (isHtml) return { text: value.replace(LIQUID, wrap), textType: 'html' };
    let text = '';
    let last = 0;
    for (const match of value.matchAll(LIQUID)) {
        text += escapeHtml(value.slice(last, match.index)) + wrap(match[0]);
        last = match.index + match[0].length;
    }
    text += escapeHtml(value.slice(last));
    return { text: text.replace(/\r?\n/g, '<br>'), textType: 'html' };
}

/**
 * Undoes {@link protectLiquid} on a translation: removes the `notranslate` wrappers around the Liquid and, for plain
 * text, turns the HTML back into text.
 *
 * @param translated - The translation of the text {@link protectLiquid} returned.
 * @param original - The value that was given to {@link protectLiquid}.
 * @param isHtml - The same as given to {@link protectLiquid}.
 * @returns The translated snippet value.
 */
export function restoreLiquid(translated: string, original: string, isHtml: boolean): string {
    if (original.search(LIQUID) < 0) return translated;
    if (isHtml) return translated.replace(NO_TRANSLATE, (_match, liquid: string) => unescapeHtml(liquid));
    return unescapeHtml(translated.replace(NO_TRANSLATE, '$1').replace(LINE_BREAK, '\n'));
}
