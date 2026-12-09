import { useRef, useState } from 'react';
import { mergeClasses, Text, Tooltip } from '@fluentui/react-components';
import { useTruncatedTextStyles } from '../../styles';

/** The most characters the tooltip shows; longer text ends with "…" (a tooltip can't scroll). */
export const TRUNCATED_TOOLTIP_MAX_LENGTH = 2000;

/** Props for {@link TruncatedText}. */
export interface TruncatedTextProps {
    /** The text, shown on one line and cut off with an ellipsis. */
    text: string;
    /** Extra class for the text element. */
    className?: string;
}

/**
 * One line of text cut off with an ellipsis. When the text doesn't fit, hovering or focusing it shows the full text
 * (line breaks kept, at most {@link TRUNCATED_TOOLTIP_MAX_LENGTH} characters) in a Fluent UI tooltip; when it fits, no
 * tooltip opens.
 */
export function TruncatedText({ text, className }: TruncatedTextProps) {
    const styles = useTruncatedTextStyles();
    const ref = useRef<HTMLSpanElement>(null);
    const [visible, setVisible] = useState(false);
    const tooltipText = text.length > TRUNCATED_TOOLTIP_MAX_LENGTH ? `${text.slice(0, TRUNCATED_TOOLTIP_MAX_LENGTH)}…` : text;

    return (
        <Tooltip
            content={{ children: tooltipText, className: styles.tooltip }}
            relationship="description"
            visible={visible}
            onVisibleChange={(_event, data) => {
                const element = ref.current;
                // Open only when the text is cut off.
                setVisible(data.visible && !!element && element.scrollWidth > element.clientWidth);
            }}
            withArrow
        >
            <Text ref={ref} className={mergeClasses(styles.text, className)}>
                {text}
            </Text>
        </Tooltip>
    );
}
