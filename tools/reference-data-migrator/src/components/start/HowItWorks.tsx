import { Fragment } from 'react';
import { Body1Strong, Button, Caption1, Tooltip } from '@fluentui/react-components';
import { ArrowRightRegular, DismissRegular } from '@fluentui/react-icons';
import { useHowItWorksStyles } from '../../styles';
import type { TaskDefinition } from '../../types';

/** Props for {@link HowItWorks}. */
export interface HowItWorksProps {
    /** The tasks, in step order. */
    tasks: readonly TaskDefinition[];
    /** Hides the strip for good (the caller stores that). */
    onDismiss: () => void;
}

/**
 * A one-line explanation under the task cards of how the tasks fit together: 1 Schema → 2 Export → 3 Import. Meant for
 * first-time users; it can be dismissed.
 */
export function HowItWorks({ tasks, onDismiss }: HowItWorksProps) {
    const styles = useHowItWorksStyles();
    return (
        <section className={styles.root} aria-label="How the tasks fit together">
            <Caption1 className={styles.label}>How it works</Caption1>
            <ol className={styles.steps}>
                {tasks.map((task, index) => (
                    <Fragment key={task.id}>
                        {index > 0 && <ArrowRightRegular className={styles.arrow} aria-hidden="true" />}
                        <li className={styles.step}>
                            <span className={styles.number} aria-hidden="true">
                                {task.step}
                            </span>
                            <Body1Strong>{task.stepLabel}</Body1Strong>
                        </li>
                    </Fragment>
                ))}
            </ol>
            <Caption1 className={styles.label}>A schema describes the data; export it with the schema, then import the file elsewhere.</Caption1>
            <Tooltip content="Hide this tip" relationship="label" withArrow>
                <Button appearance="subtle" size="small" icon={<DismissRegular />} onClick={onDismiss} />
            </Tooltip>
        </section>
    );
}
