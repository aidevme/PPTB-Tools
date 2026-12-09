import type { ReactElement } from 'react';
import { Caption1, Subtitle1, Text, mergeClasses } from '@fluentui/react-components';
import { ArrowRightRegular } from '@fluentui/react-icons';
import { useTaskCardStyles } from '../../styles';
import type { TaskAvailability, TaskDefinition } from '../../types';

/** Props for {@link TaskCard}. */
export interface TaskCardProps {
    task: TaskDefinition;
    /** The task's icon, shown on a tinted circle in its accent color. */
    icon: ReactElement;
    /** Whether the task can be started; an unavailable card is disabled and shows the reason. */
    availability: TaskAvailability;
    /** Opens the task. */
    onSelect: () => void;
}

/**
 * One task on the start page: a large card with the step number, an icon on a circle in the task's accent color, the
 * title, a description and a **Start** action. The whole card is a native button (click, Enter or Space opens the
 * task); it lifts and fills its icon circle on hover, without motion when the user prefers reduced motion. An
 * unavailable task is disabled and says why.
 */
export function TaskCard({ task, icon, availability, onSelect }: TaskCardProps) {
    const styles = useTaskCardStyles();
    const disabled = !availability.available;
    const descriptionId = `task-${task.id}-description`;
    return (
        <button
            type="button"
            className={mergeClasses(styles.root, styles[task.accent], disabled && styles.disabled)}
            disabled={disabled}
            aria-describedby={descriptionId}
            onClick={onSelect}
        >
            <span className={styles.icon} aria-hidden="true">
                {icon}
            </span>
            <Caption1 className={styles.step}>Step {task.step}</Caption1>
            <Subtitle1 as="h2">{task.title}</Subtitle1>
            <Text id={descriptionId} className={styles.description}>
                {task.description}
            </Text>
            {availability.available ? (
                <span className={styles.action}>
                    Start <ArrowRightRegular aria-hidden="true" />
                </span>
            ) : (
                <Caption1 className={styles.reason}>{availability.reason}</Caption1>
            )}
        </button>
    );
}
