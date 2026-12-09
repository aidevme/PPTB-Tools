import { useMemo } from 'react';
import Prism from 'prismjs';
import { formatHtml } from '../../core';
import { useHtmlCodeViewStyles } from '../../styles';

/** Props for {@link HtmlCodeView}. */
export interface HtmlCodeViewProps {
    /** The snippet HTML to show. */
    html: string;
    /** Accessible name of the code region. */
    label: string;
}

/**
 * Shows snippet HTML like a code editor, read-only: beautified by `formatHtml` (js-beautify, including the CSS and
 * JavaScript in `<style>` and `<script>` blocks), syntax-highlighted with Prism, with line numbers. The colours come
 * from Fluent tokens, so it follows the light and dark themes. Only for reading: the stored value isn't changed.
 * Prism escapes the code it highlights, so the markup it returns contains no HTML from the snippet itself.
 */
export function HtmlCodeView({ html, label }: HtmlCodeViewProps) {
    const styles = useHtmlCodeViewStyles();
    const formatted = useMemo(() => formatHtml(html), [html]);
    const highlighted = useMemo(() => Prism.highlight(formatted, Prism.languages.markup, 'markup'), [formatted]);
    const lineCount = formatted.split('\n').length;

    if (!html.trim()) return <div className={styles.empty}>No value.</div>;

    return (
        <div className={styles.root} role="region" aria-label={label} tabIndex={0}>
            <div className={styles.gutter} aria-hidden="true">
                {Array.from({ length: lineCount }, (_, index) => (
                    <span key={index}>{index + 1}</span>
                ))}
            </div>
            <pre className={styles.code}>
                <code className="language-markup" dangerouslySetInnerHTML={{ __html: highlighted }} />
            </pre>
        </div>
    );
}
