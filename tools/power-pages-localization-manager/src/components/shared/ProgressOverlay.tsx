import { Body1Strong, Caption1, Portal, ProgressBar, Spinner, Text } from '@fluentui/react-components';
import { useProgressOverlayStyles } from '../../styles';

/** Props for {@link ProgressOverlay}. */
export interface ProgressOverlayProps {
    /** Shows the overlay. */
    open: boolean;
    /** What's being done, for example `Creating translation 3 of 6`. */
    label: string;
    /** The item being worked on now, for example the snippet name. */
    current?: string;
    /** More about the current item, for example its language. */
    detail?: string;
    /** How many items are done. */
    done: number;
    /** How many items there are in all. */
    total: number;
}

/**
 * A full-screen spinner over the whole tool (above any dialog) while a long write runs, showing the progress and the
 * item being worked on. It blocks the page until it's closed; it announces the progress to screen readers.
 */
export function ProgressOverlay({ open, label, current, detail, done, total }: ProgressOverlayProps) {
    const styles = useProgressOverlayStyles();
    if (!open) return null;
    return (
        <Portal>
            <div className={styles.overlay} aria-busy="true">
                <div className={styles.panel} role="status" aria-live="polite">
                    <Spinner size="large" />
                    <Text size={400} weight="semibold">
                        {label}
                    </Text>
                    {current && <Body1Strong className={styles.current}>{current}</Body1Strong>}
                    {detail && <Caption1 className={styles.detail}>{detail}</Caption1>}
                    <ProgressBar className={styles.progress} value={total > 0 ? done / total : undefined} thickness="large" />
                </div>
            </div>
        </Portal>
    );
}
