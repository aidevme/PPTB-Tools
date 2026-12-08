import { mergeClasses } from '@fluentui/react-components';
import { CheckmarkRegular } from '@fluentui/react-icons';
import { useStepIndicatorStyles } from '../../styles';

/** Props for {@link StepIndicator}. */
export interface StepIndicatorProps<T extends string> {
    /** The steps, in order. */
    steps: readonly T[];
    /** The label of each step. */
    labels: Record<T, string>;
    /** The current step. */
    step: T;
    /** Whether a step can be opened; all can by default. */
    isEnabled?: (step: T) => boolean;
    onSelect: (step: T) => void;
    /** The list's accessible name, for example "Create schema steps". */
    ariaLabel: string;
}

/**
 * A wizard's step indicator: the steps as numbered buttons joined by a line. The current step is filled, earlier steps
 * show a checkmark, and steps that can't be opened yet are disabled.
 */
export function StepIndicator<T extends string>({ steps, labels, step, isEnabled, onSelect, ariaLabel }: StepIndicatorProps<T>) {
    const styles = useStepIndicatorStyles();
    const currentIndex = steps.indexOf(step);
    return (
        <ol className={styles.root} aria-label={ariaLabel}>
            {steps.map((item, index) => {
                const current = index === currentIndex;
                const done = index < currentIndex;
                return (
                    <li key={item} className={styles.item}>
                        {index > 0 && <span className={mergeClasses(styles.connector, done || current ? styles.connectorDone : undefined)} aria-hidden="true" />}
                        <button
                            type="button"
                            className={mergeClasses(styles.step, current && styles.current)}
                            disabled={isEnabled ? !isEnabled(item) : false}
                            aria-current={current ? 'step' : undefined}
                            onClick={() => onSelect(item)}
                        >
                            <span className={mergeClasses(styles.number, current && styles.numberCurrent, done && styles.numberDone)} aria-hidden="true">
                                {done ? <CheckmarkRegular /> : index + 1}
                            </span>
                            {labels[item]}
                        </button>
                    </li>
                );
            })}
        </ol>
    );
}
