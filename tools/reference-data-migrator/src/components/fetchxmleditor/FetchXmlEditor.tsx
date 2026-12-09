import { useMemo, useRef, type KeyboardEvent, type UIEvent } from 'react';
import { Button, mergeClasses, Tooltip } from '@fluentui/react-components';
import { TextIndentIncreaseRegular } from '@fluentui/react-icons';
import { formatXml, tokenizeXml, type XmlTokenType } from '../../core';
import { useFetchXmlEditorStyles } from '../../styles';

/** Props for {@link FetchXmlEditor}. */
export interface FetchXmlEditorProps {
    /** The FetchXML. */
    value: string;
    /** Called on every edit. */
    onChange: (value: string) => void;
    /** Called when an edit is finished: the editor loses focus, or the FetchXML was formatted. */
    onCommit?: (value: string) => void;
    /** The editor's accessible name. */
    ariaLabel: string;
    placeholder?: string;
    /** Marks the editor as invalid (red border). */
    invalid?: boolean;
    /** The height in lines; the editor can be resized vertically. */
    rows?: number;
    /** The ID of the element describing the editor, such as a field's hint or error. */
    describedBy?: string;
}

/**
 * A small code editor for FetchXML: XML syntax highlighting, line numbers, and **Format** (also Shift+Alt+F), which
 * pretty-prints the XML (when its tags balance). The text is edited in a transparent textarea laid over the
 * highlighted code, so selection, undo and the clipboard work as in any text box. Tab moves the focus as usual.
 */
export function FetchXmlEditor({ value, onChange, onCommit, ariaLabel, placeholder, invalid, rows = 8, describedBy }: FetchXmlEditorProps) {
    const styles = useFetchXmlEditorStyles();
    const highlight = useRef<HTMLPreElement>(null);
    const gutter = useRef<HTMLDivElement>(null);
    const tokens = useMemo(() => tokenizeXml(value), [value]);
    const lineCount = Math.max(1, value.split('\n').length);
    const classOf: Record<XmlTokenType, string | undefined> = {
        punctuation: styles.punctuation,
        tagName: styles.tagName,
        attributeName: styles.attributeName,
        attributeValue: styles.attributeValue,
        comment: styles.comment,
        text: undefined,
        whitespace: undefined,
    };

    const format = () => {
        const formatted = formatXml(value);
        if (formatted !== value) onChange(formatted);
        onCommit?.(formatted);
    };
    const syncScroll = (event: UIEvent<HTMLTextAreaElement>) => {
        const { scrollTop, scrollLeft } = event.currentTarget;
        if (highlight.current) {
            highlight.current.scrollTop = scrollTop;
            highlight.current.scrollLeft = scrollLeft;
        }
        if (gutter.current) gutter.current.scrollTop = scrollTop;
    };
    const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.shiftKey && event.altKey && (event.key === 'F' || event.key === 'f')) {
            event.preventDefault();
            format();
        }
    };

    return (
        <div className={styles.root}>
            <div className={styles.toolbar}>
                <Tooltip content="Format the FetchXML (Shift+Alt+F)" relationship="description" withArrow>
                    <Button size="small" appearance="subtle" icon={<TextIndentIncreaseRegular />} disabled={!value.trim()} onClick={format}>
                        Format
                    </Button>
                </Tooltip>
            </div>
            <div className={mergeClasses(styles.frame, invalid && styles.invalid)} style={{ height: `calc(${rows} * 20px + 16px)` }}>
                <div ref={gutter} className={styles.gutter} aria-hidden="true">
                    {Array.from({ length: lineCount }, (_, i) => (
                        <div key={i}>{i + 1}</div>
                    ))}
                </div>
                <div className={styles.editor}>
                    <pre ref={highlight} className={mergeClasses(styles.layer, styles.highlight)} aria-hidden="true">
                        {tokens.map((token, i) => (
                            <span key={i} className={classOf[token.type]}>
                                {token.text}
                            </span>
                        ))}
                        {/* Keeps the last empty line as tall as the textarea's. */}
                        {'\n'}
                    </pre>
                    <textarea
                        className={mergeClasses(styles.layer, styles.input)}
                        value={value}
                        placeholder={placeholder}
                        aria-label={ariaLabel}
                        aria-invalid={invalid || undefined}
                        aria-describedby={describedBy}
                        spellCheck={false}
                        autoCapitalize="off"
                        autoComplete="off"
                        wrap="off"
                        onChange={(event) => onChange(event.target.value)}
                        onBlur={() => onCommit?.(value)}
                        onScroll={syncScroll}
                        onKeyDown={onKeyDown}
                    />
                </div>
            </div>
        </div>
    );
}
