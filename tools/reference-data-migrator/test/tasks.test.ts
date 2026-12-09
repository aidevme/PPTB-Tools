import { describe, expect, it } from 'vitest';
import { NO_CONNECTION_REASON, TASKS, taskAvailability, taskById, taskEnvironment } from '../src/core';
import type { ToolConnections } from '../src/types';

const source = { id: 'a', name: 'contoso-dev', url: 'https://dev.crm.dynamics.com', environment: 'Dev' } as ToolBoxAPI.Connection;
const target = { id: 'b', name: 'contoso-test', url: 'https://test.crm.dynamics.com', environment: 'Test' } as ToolBoxAPI.Connection;

describe('tasks', () => {
    it('lists Create schema, Export data and Import data in step order', () => {
        expect(TASKS.map((task) => [task.id, task.step])).toEqual([
            ['createSchema', 1],
            ['exportData', 2],
            ['importData', 3],
        ]);
        expect(taskById('exportData').title).toBe('Export data');
    });

    it('needs the primary connection for every task', () => {
        const none: ToolConnections = { primary: null, secondary: null };
        for (const task of TASKS) {
            expect(taskAvailability(task.id, none)).toEqual({ available: false, reason: NO_CONNECTION_REASON });
            expect(taskAvailability(task.id, { primary: source, secondary: null })).toEqual({ available: true });
        }
    });

    it('imports into the secondary connection when there is one', () => {
        expect(taskEnvironment('importData', { primary: source, secondary: target })).toBe(target);
        expect(taskEnvironment('importData', { primary: source, secondary: null })).toBe(source);
        expect(taskEnvironment('exportData', { primary: source, secondary: target })).toBe(source);
        expect(taskEnvironment('createSchema', { primary: null, secondary: target })).toBeNull();
    });
});
