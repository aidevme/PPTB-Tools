import type { ReactNode } from 'react';
import { Badge, Title3, Toolbar, ToolbarButton, ToolbarDivider, Tooltip } from '@fluentui/react-components';
import { ArrowLeftRegular } from '@fluentui/react-icons';
import { taskById, taskEnvironment } from '../../core';
import { useTaskPageStyles } from '../../styles';
import type { TaskId, ToolConnections } from '../../types';
import { TaskIcon } from '../shared/TaskIcon';

/** Props for {@link TaskPage}. */
export interface TaskPageProps {
    task: TaskId;
    /** The tool's connections; the title names the environment the task uses. */
    connections: ToolConnections;
    /** Back to the start page. */
    onBack: () => void;
    /** Disables **Back**, for example while an export runs. */
    backDisabled?: boolean;
    /** The task's own command bar buttons, after **Back**. */
    commands?: ReactNode;
    /** The task's content. */
    children: ReactNode;
}

/**
 * The frame of one task, shown in place of the start page: a command bar with **Back** and the task's commands, the
 * task title with the environment it uses, and the task's content.
 */
export function TaskPage({ task, connections, onBack, backDisabled, commands, children }: TaskPageProps) {
    const styles = useTaskPageStyles();
    const definition = taskById(task);
    const environment = taskEnvironment(task, connections);
    return (
        <div className={styles.root}>
            <Toolbar className={styles.toolbar} aria-label={`${definition.title} commands`}>
                <Tooltip content="Go back to the start page." relationship="description" withArrow>
                    <ToolbarButton icon={<ArrowLeftRegular />} disabled={backDisabled} onClick={onBack}>
                        Back
                    </ToolbarButton>
                </Tooltip>
                {commands && (
                    <>
                        <ToolbarDivider />
                        {commands}
                    </>
                )}
            </Toolbar>
            <div className={styles.title}>
                <span className={styles.icon} aria-hidden="true">
                    <TaskIcon task={task} />
                </span>
                <Title3 as="h1">{definition.title}</Title3>
                {environment && (
                    <Badge appearance="outline" color={task === 'importData' ? 'warning' : 'brand'} shape="rounded">
                        {task === 'importData' ? 'Target' : 'Source'}: {environment.name}
                    </Badge>
                )}
            </div>
            {children}
        </div>
    );
}
