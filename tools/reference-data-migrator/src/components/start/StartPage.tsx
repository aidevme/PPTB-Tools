import { useEffect, useState } from 'react';
import { Text, Title2 } from '@fluentui/react-components';
import { Slide, Stagger } from '@fluentui/react-motion-components-preview';
import { TASKS, taskAvailability } from '../../core';
import { useStartPageStyles } from '../../styles';
import type { TaskId, ToolConnections } from '../../types';
import { TaskIcon } from '../shared/TaskIcon';
import { HowItWorks } from './HowItWorks';
import { TaskCard } from './TaskCard';

/** Milliseconds between one task card starting to slide in and the next. */
const CARD_DELAY_MS = 100;

/**
 * Turns true on the first painted frame after the page mounts, so the card entrance plays where the user can see it.
 * `requestAnimationFrame` doesn't run while the tab is hidden, so the animation waits until PPTB shows the tool.
 */
function useCardsVisible(): boolean {
    const [visible, setVisible] = useState(false);
    useEffect(() => {
        const frame = requestAnimationFrame(() => setVisible(true));
        return () => cancelAnimationFrame(frame);
    }, []);
    return visible;
}

/** Props for {@link StartPage}. */
export interface StartPageProps {
    /** The tool's connections; every task needs the primary one. */
    connections: ToolConnections;
    /** True when the "how it works" strip is shown. */
    showHowItWorks: boolean;
    /** Hides the "how it works" strip for good. */
    onDismissHowItWorks: () => void;
    /**
     * Opens a task.
     *
     * @param task - The selected task.
     */
    onSelectTask: (task: TaskId) => void;
}

/**
 * The first page of the tool: "What would you like to do?" with one large card per task (Create schema, Export data,
 * Import data) and, for first-time users, a strip explaining how the tasks fit together. Selecting a card opens its
 * task directly. The cards slide up one after another, 100 ms apart. Reads nothing and writes nothing.
 */
export function StartPage({ connections, showHowItWorks, onDismissHowItWorks, onSelectTask }: StartPageProps) {
    const styles = useStartPageStyles();
    const cardsVisible = useCardsVisible();
    return (
        <div className={styles.root}>
            <div className={styles.intro}>
                <Title2 as="h1">What would you like to do?</Title2>
                <Text size={400} className={styles.lead}>
                    Move configuration data between Dataverse environments. Compatible with the Configuration Migration tool&apos;s schema and data files.
                </Text>
            </div>
            {/* The cards slide up one by one, left to right, 100 ms apart. */}
            <div className={styles.grid}>
                <Stagger visible={cardsVisible} itemDelay={CARD_DELAY_MS}>
                    {TASKS.map((task) => (
                        <Slide key={task.id} outY="20px">
                            {/* TaskCard can't hold a ref, so the animation drives this wrapper. */}
                            <div className={styles.cell}>
                                <TaskCard
                                    task={task}
                                    icon={<TaskIcon task={task.id} />}
                                    availability={taskAvailability(task.id, connections)}
                                    onSelect={() => onSelectTask(task.id)}
                                />
                            </div>
                        </Slide>
                    ))}
                </Stagger>
            </div>
            {showHowItWorks && <HowItWorks tasks={TASKS} onDismiss={onDismissHowItWorks} />}
        </div>
    );
}
