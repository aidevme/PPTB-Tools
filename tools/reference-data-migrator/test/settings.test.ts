import { afterEach, describe, expect, it, vi } from 'vitest';
import { mergeToolConfig, toolConfig, toolConfigEquals, type ToolConfig } from '../src/config';
import { loadToolConfig, saveToolConfig, TOOL_CONFIG_KEY } from '../src/services';

/** Stubs PPTB's tool settings with an in-memory store; returns the store and the stub. */
function stubSettings(initial: Record<string, unknown> = {}, options: { failGet?: boolean; failSet?: boolean } = {}) {
    const store: Record<string, unknown> = { ...initial };
    const settings = {
        get: vi.fn(async (key: string) => {
            if (options.failGet) throw new Error('read failed');
            return store[key];
        }),
        set: vi.fn(async (key: string, value: unknown) => {
            if (options.failSet) throw new Error('write failed');
            store[key] = value;
        }),
    };
    vi.stubGlobal('window', { toolboxAPI: { settings } });
    return { store, settings };
}

/** The Import defaults, which these tests don't change. */
const IMPORT_DEFAULTS = { userMode: 'me' } as const;

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('tool config', () => {
    it('reads its defaults from the bundled JSON', () => {
        expect(toolConfig).toEqual({ general: { onlySolutionsWithTables: false }, import: IMPORT_DEFAULTS });
    });

    it('merges stored values over the defaults', () => {
        expect(mergeToolConfig({ general: { onlySolutionsWithTables: true }, import: IMPORT_DEFAULTS })).toEqual({ general: { onlySolutionsWithTables: true }, import: IMPORT_DEFAULTS });
    });

    it('falls back to the defaults for missing, mistyped and unknown values', () => {
        for (const saved of [undefined, null, 'x', 42, {}, { general: 'x' }, { general: { onlySolutionsWithTables: 'yes' } }]) {
            expect(mergeToolConfig(saved)).toEqual(toolConfig);
        }
        expect(mergeToolConfig({ general: { onlySolutionsWithTables: true, extra: 1 }, other: true })).toEqual({
            general: { onlySolutionsWithTables: true },
            import: IMPORT_DEFAULTS,
        });
    });

    it('keeps a valid user mapping and falls back to the default for any other', () => {
        expect(mergeToolConfig({ import: { userMode: 'keep' } }).import).toEqual({ userMode: 'keep' });
        for (const userMode of [undefined, null, 'x', 1, true]) {
            expect(mergeToolConfig({ import: { userMode } }).import).toEqual(IMPORT_DEFAULTS);
        }
        expect(mergeToolConfig({ import: 'x' }).import).toEqual(IMPORT_DEFAULTS);
    });

    it('compares settings by value', () => {
        const on: ToolConfig = { general: { onlySolutionsWithTables: true }, import: IMPORT_DEFAULTS };
        expect(toolConfigEquals(mergeToolConfig(on), on)).toBe(true);
        expect(toolConfigEquals(on, toolConfig)).toBe(false);
        expect(toolConfigEquals({ ...toolConfig, import: { userMode: 'keep' } }, toolConfig)).toBe(false);
    });
});

describe('loadToolConfig and saveToolConfig', () => {
    it('loads the defaults outside PPTB, and refuses to save there', async () => {
        vi.stubGlobal('window', {});
        expect(await loadToolConfig()).toEqual(toolConfig);
        await expect(saveToolConfig(toolConfig)).rejects.toThrow(/inside Power Platform ToolBox/);
    });

    it('loads the defaults when nothing is stored', async () => {
        stubSettings();
        expect(await loadToolConfig()).toEqual(toolConfig);
    });

    it('saves the settings under one key and loads them back', async () => {
        const { store } = stubSettings();
        await saveToolConfig({ general: { onlySolutionsWithTables: true }, import: IMPORT_DEFAULTS });
        expect(store[TOOL_CONFIG_KEY]).toEqual({ general: { onlySolutionsWithTables: true }, import: IMPORT_DEFAULTS });
        expect(await loadToolConfig()).toEqual({ general: { onlySolutionsWithTables: true }, import: IMPORT_DEFAULTS });
    });

    it('carries over the value 1.0.0 stored under its own key', async () => {
        stubSettings({ 'schema.onlySolutionsWithTables': true });
        expect(await loadToolConfig()).toEqual({ general: { onlySolutionsWithTables: true }, import: IMPORT_DEFAULTS });
    });

    it('prefers the stored settings over the 1.0.0 key', async () => {
        stubSettings({ [TOOL_CONFIG_KEY]: { general: { onlySolutionsWithTables: false }, import: IMPORT_DEFAULTS }, 'schema.onlySolutionsWithTables': true });
        expect(await loadToolConfig()).toEqual({ general: { onlySolutionsWithTables: false }, import: IMPORT_DEFAULTS });
    });

    it('loads the defaults when reading fails, and passes a failed save on', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        stubSettings({}, { failGet: true, failSet: true });
        expect(await loadToolConfig()).toEqual(toolConfig);
        await expect(saveToolConfig(toolConfig)).rejects.toThrow('write failed');
    });
});
