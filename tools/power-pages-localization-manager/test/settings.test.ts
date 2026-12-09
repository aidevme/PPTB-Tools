import { afterEach, describe, expect, it, vi } from 'vitest';
import { mergeToolConfig, toolConfig, toolConfigEquals, type ToolConfig } from '../src/config';
import { loadToolConfig, saveToolConfig, TOOL_CONFIG_KEY } from '../src/services/settingsService';

const GLOBAL_ENDPOINT = 'https://api.cognitive.microsofttranslator.com';

/** Stubs PPTB's tool settings with an in-memory store; returns the store. */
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
    return store;
}

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

const configured: ToolConfig = {
    connectedServices: { provider: 'azure', azure: { endpoint: 'https://westeurope.api.cognitive.microsoft.com', region: 'westeurope', key: 'k' } },
};

describe('tool config', () => {
    it('reads its defaults from the bundled JSON', () => {
        expect(toolConfig).toEqual({ connectedServices: { provider: 'azure', azure: { endpoint: GLOBAL_ENDPOINT, region: '', key: '' } } });
    });

    it('merges stored values over the defaults, trimming the strings', () => {
        expect(
            mergeToolConfig({
                connectedServices: { provider: 'deepl', azure: { endpoint: ' https://x.example ', region: ' westeurope ', key: ' k ' } },
            }),
        ).toEqual({ connectedServices: { provider: 'deepl', azure: { endpoint: 'https://x.example', region: 'westeurope', key: 'k' } } });
    });

    it('falls back to the defaults for missing, mistyped and unknown values', () => {
        for (const saved of [undefined, null, 'x', {}, { connectedServices: 'x' }, { connectedServices: { provider: 'bing', azure: 'x' } }]) {
            expect(mergeToolConfig(saved)).toEqual(toolConfig);
        }
        expect(mergeToolConfig({ connectedServices: { azure: { endpoint: '   ', region: 1, key: 'k', extra: true } }, other: 1 })).toEqual({
            connectedServices: { provider: 'azure', azure: { endpoint: GLOBAL_ENDPOINT, region: '', key: 'k' } },
        });
    });

    it('compares settings by value', () => {
        expect(toolConfigEquals(mergeToolConfig(configured), configured)).toBe(true);
        expect(toolConfigEquals(configured, toolConfig)).toBe(false);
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
        const store = stubSettings();
        await saveToolConfig(configured);
        expect(store[TOOL_CONFIG_KEY]).toEqual(configured);
        expect(await loadToolConfig()).toEqual(configured);
    });

    it('carries over the values earlier versions stored under their own keys', async () => {
        stubSettings({ 'translation.provider': 'google', 'translation.azure': { endpoint: GLOBAL_ENDPOINT, region: 'westeurope', key: 'old' } });
        expect(await loadToolConfig()).toEqual({
            connectedServices: { provider: 'google', azure: { endpoint: GLOBAL_ENDPOINT, region: 'westeurope', key: 'old' } },
        });
    });

    it('prefers the stored settings over the old keys', async () => {
        stubSettings({ [TOOL_CONFIG_KEY]: configured, 'translation.provider': 'google', 'translation.azure': { key: 'old' } });
        expect(await loadToolConfig()).toEqual(configured);
    });

    it('loads the defaults when reading fails, and passes a failed save on', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        stubSettings({}, { failGet: true, failSet: true });
        expect(await loadToolConfig()).toEqual(toolConfig);
        await expect(saveToolConfig(toolConfig)).rejects.toThrow('write failed');
    });
});
