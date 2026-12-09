import { mergeToolConfig, toolConfig, type ToolConfig } from '../config';

/** The keys of the tool's interface state, stored with PPTB's tool settings next to the settings themselves. */
export const SETTING_KEYS = {
    /** True once the user dismissed the "how it works" strip on the start page. */
    howItWorksDismissed: 'start.howItWorksDismissed',
} as const;

/** The key the Settings panel's values are stored under, as one {@link ToolConfig}. */
export const TOOL_CONFIG_KEY = 'toolConfig';

/** Where 1.0.0 stored Show only solution(s) that contain table(s), before the settings became one value. */
const LEGACY_ONLY_SOLUTIONS_WITH_TABLES_KEY = 'schema.onlySolutionsWithTables';

/**
 * Reads the Settings panel's values: the bundled defaults with the stored values applied. When nothing is stored
 * under {@link TOOL_CONFIG_KEY} yet, a value 1.0.0 saved under its own key is carried over.
 *
 * @returns The settings; the defaults outside PPTB or when reading fails (the failure is logged).
 */
export async function loadToolConfig(): Promise<ToolConfig> {
    const api = window.toolboxAPI?.settings;
    if (!api) return { ...toolConfig };
    try {
        const stored = await api.get(TOOL_CONFIG_KEY);
        if (stored !== undefined && stored !== null) return mergeToolConfig(stored);
        const legacy = await api.get(LEGACY_ONLY_SOLUTIONS_WITH_TABLES_KEY);
        return mergeToolConfig({ general: { onlySolutionsWithTables: legacy } });
    } catch (error) {
        console.error('Error reading the settings:', error);
        return { ...toolConfig };
    }
}

/**
 * Saves the Settings panel's values, replacing the stored ones.
 *
 * @param config - The settings to store.
 * @throws When PPTB isn't available or the save fails, so the Settings panel can say so.
 */
export async function saveToolConfig(config: ToolConfig): Promise<void> {
    const api = window.toolboxAPI?.settings;
    if (!api) throw new Error('Settings can only be saved inside Power Platform ToolBox.');
    await api.set(TOOL_CONFIG_KEY, { ...config });
}

/**
 * Reads one of the tool's settings. Returns `undefined` outside PPTB or when reading fails.
 *
 * @param key - The setting key.
 * @returns The stored value, or `undefined`.
 */
export async function readSetting(key: string): Promise<unknown> {
    if (!window.toolboxAPI?.settings) return undefined;
    try {
        return await window.toolboxAPI.settings.get(key);
    } catch (error) {
        console.error(`Error reading the setting '${key}':`, error);
        return undefined;
    }
}

/**
 * Stores one of the tool's settings. Does nothing outside PPTB; a failure is logged, not thrown, because settings only
 * remember preferences.
 *
 * @param key - The setting key.
 * @param value - The value to store.
 */
export async function writeSetting(key: string, value: unknown): Promise<void> {
    if (!window.toolboxAPI?.settings) return;
    try {
        await window.toolboxAPI.settings.set(key, value);
    } catch (error) {
        console.error(`Error saving the setting '${key}':`, error);
    }
}
