import { useHtmlPreviewStyles } from '../../styles';

/** Props for {@link HtmlPreview}. */
export interface HtmlPreviewProps {
    /** The snippet HTML to render. */
    html: string;
    /** Accessible title of the frame. */
    title: string;
}

/**
 * Renders snippet HTML in a fully sandboxed iframe: no scripts, forms or same-origin access, so the HTML can't
 * run code inside the tool. Liquid tags are shown as text, because only the Power Pages runtime evaluates them.
 */
export function HtmlPreview({ html, title }: HtmlPreviewProps) {
    const styles = useHtmlPreviewStyles();
    return <iframe className={styles.frame} title={title} sandbox="" srcDoc={html} />;
}
