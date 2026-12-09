import type { TaskAvailability, TaskDefinition, TaskId, ToolConnections } from '../types';

/** The tasks on the start page, in the order they're used: Schema, then Export, then Import. */
export const TASKS: readonly TaskDefinition[] = [
    {
        id: 'createSchema',
        title: 'Create schema',
        description: 'Describe the tables, columns and relationships to export, and how records are matched when they are imported.',
        step: 1,
        stepLabel: 'Schema',
        accent: 'brand',
    },
    {
        id: 'exportData',
        title: 'Export data',
        description: 'Export the data a schema describes from the connected environment into a .zip file.',
        step: 2,
        stepLabel: 'Export',
        accent: 'teal',
    },
    {
        id: 'importData',
        title: 'Import data',
        description: 'Import a data file into an environment. You review every change before anything is written.',
        step: 3,
        stepLabel: 'Import',
        accent: 'orange',
    },
];

/** The message shown on every task while no environment is connected. */
export const NO_CONNECTION_REASON = 'Connect to a Dataverse environment in PPTB first.';

/**
 * Finds a task by id.
 *
 * @param id - The task id.
 * @returns The task.
 */
export function taskById(id: TaskId): TaskDefinition {
    const task = TASKS.find((candidate) => candidate.id === id);
    if (!task) throw new Error(`Unknown task: ${id}`);
    return task;
}

/**
 * Says whether a task can be started. Every task needs the primary connection: Create schema reads its metadata,
 * Export data its records, and Import data writes to it unless a secondary connection is the target.
 *
 * @param _task - The task (all tasks currently have the same requirement).
 * @param connections - The tool's connections.
 * @returns Whether the task is available, with the reason when it isn't.
 */
export function taskAvailability(_task: TaskId, connections: ToolConnections): TaskAvailability {
    return connections.primary ? { available: true } : { available: false, reason: NO_CONNECTION_REASON };
}

/**
 * The environment a task reads from or writes to, for the task page's header: Import data targets the secondary
 * connection when there is one; everything else uses the primary connection.
 *
 * @param task - The task.
 * @param connections - The tool's connections.
 * @returns The connection, or `null` when there's none.
 */
export function taskEnvironment(task: TaskId, connections: ToolConnections): ToolBoxAPI.Connection | null {
    if (task === 'importData' && connections.secondary) return connections.secondary;
    return connections.primary;
}
