/**
 * Formatting and syntax highlighting for small XML documents such as FetchXML. Pure functions: no DOM, no I/O.
 *
 * Both work on text the user is still typing, so neither requires well-formed XML: the tokenizer always covers the
 * whole input, and the formatter returns the input unchanged when its tags don't balance.
 */

/** The kind of a piece of XML, for highlighting. */
export type XmlTokenType = 'punctuation' | 'tagName' | 'attributeName' | 'attributeValue' | 'comment' | 'text' | 'whitespace';

/** A piece of XML text. Concatenating the `text` of all tokens gives back the input. */
export interface XmlToken {
    type: XmlTokenType;
    text: string;
}

/**
 * Splits XML into tokens for highlighting. Incomplete markup (an unclosed tag or comment while typing) runs to the end
 * of the input.
 *
 * @param xml - The XML.
 * @returns The tokens, covering the whole input in order.
 */
export function tokenizeXml(xml: string): XmlToken[] {
    const tokens: XmlToken[] = [];
    const push = (type: XmlTokenType, text: string) => {
        if (text) tokens.push({ type, text });
    };
    let i = 0;
    while (i < xml.length) {
        if (xml.startsWith('<!--', i)) {
            const end = xml.indexOf('-->', i + 4);
            const stop = end === -1 ? xml.length : end + 3;
            push('comment', xml.slice(i, stop));
            i = stop;
            continue;
        }
        if (xml[i] !== '<') {
            const next = xml.indexOf('<', i);
            const stop = next === -1 ? xml.length : next;
            push('text', xml.slice(i, stop));
            i = stop;
            continue;
        }
        // A tag: <, </ or <?, the name, then attributes until > or the end.
        const open = /^<[/?!]?/.exec(xml.slice(i))![0];
        push('punctuation', open);
        i += open.length;
        const name = /^[^\s/>?=]*/.exec(xml.slice(i))![0];
        push('tagName', name);
        i += name.length;
        while (i < xml.length && xml[i] !== '>') {
            const rest = xml.slice(i);
            const close = /^[/?]>/.exec(rest);
            if (close) break;
            const space = /^\s+/.exec(rest);
            if (space) {
                push('whitespace', space[0]);
                i += space[0].length;
                continue;
            }
            if (rest[0] === '"' || rest[0] === "'") {
                const end = xml.indexOf(rest[0], i + 1);
                const stop = end === -1 ? xml.length : end + 1;
                push('attributeValue', xml.slice(i, stop));
                i = stop;
                continue;
            }
            if (rest[0] === '=') {
                push('punctuation', '=');
                i += 1;
                continue;
            }
            const attribute = /^[^\s=/>"'?]+/.exec(rest)?.[0] ?? rest[0];
            push('attributeName', attribute);
            i += attribute.length;
        }
        const end = /^[/?]?>/.exec(xml.slice(i))?.[0];
        if (end) {
            push('punctuation', end);
            i += end.length;
        }
    }
    return tokens;
}

/** Collapses the whitespace between a tag's attributes to single spaces, leaving quoted values alone. */
function normalizeTag(tag: string): string {
    let result = '';
    let quote: string | null = null;
    for (let i = 0; i < tag.length; i++) {
        const c = tag[i];
        if (quote) {
            result += c;
            if (c === quote) quote = null;
        } else if (c === '"' || c === "'") {
            quote = c;
            result += c;
        } else if (/\s/.test(c)) {
            if (!/\s$/.test(result)) result += ' ';
        } else {
            result += c;
        }
    }
    return result
        .replace(/^<\s+/, '<')
        .replace(/\s*\/>$/, ' />')
        .replace(/\s+>$/, '>');
}

/**
 * Pretty-prints XML: one element per line, indented by depth. An element that holds only text stays on one line;
 * comments and processing instructions keep their own line. Attribute values are left as they are.
 *
 * @param xml - The XML.
 * @param indent - The indentation per level.
 * @returns The formatted XML, or the input unchanged when it is empty or its tags don't balance.
 */
export function formatXml(xml: string, indent = '  '): string {
    const source = xml.trim();
    if (!source) return xml;
    const parts = source.match(/<!--[\s\S]*?-->|<[^>]*>|[^<]+/g);
    if (!parts || parts.join('').length !== source.length) return xml;

    const lines: string[] = [];
    const stack: string[] = [];
    for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        const pad = indent.repeat(stack.length);
        if (part.startsWith('<!--') || part.startsWith('<?') || part.startsWith('<!')) {
            lines.push(pad + part.trim());
            continue;
        }
        if (!part.startsWith('<')) {
            const text = part.trim();
            if (text) lines.push(pad + text);
            continue;
        }
        if (!part.endsWith('>')) return xml;
        const tag = normalizeTag(part);
        const name = /^<\/?\s*([^\s/>]+)/.exec(tag)?.[1];
        if (!name) return xml;
        if (tag.startsWith('</')) {
            if (stack.pop() !== name) return xml;
            lines.push(indent.repeat(stack.length) + tag);
        } else if (tag.endsWith('/>')) {
            lines.push(pad + tag);
        } else {
            // <name>text</name> stays on one line.
            const text = parts[i + 1];
            const close = parts[i + 2];
            if (text !== undefined && !text.startsWith('<') && close !== undefined && normalizeTag(close) === `</${name}>`) {
                lines.push(pad + tag + text.trim() + `</${name}>`);
                i += 2;
                continue;
            }
            lines.push(pad + tag);
            stack.push(name);
        }
    }
    return stack.length > 0 ? xml : lines.join('\n');
}
