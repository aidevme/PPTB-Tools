/** The keys of the tool's own settings, stored with PPTB's tool settings. */
export const SETTING_KEYS = {
    /** True once the user dismissed the "how it works" strip on the start page. */
    howItWorksDismissed: 'start.howItWorksDismissed',
    /**
     * True when the Tables step in Create schema starts with **Show only solutions that contain tables** on. Saved from
     * the Settings panel; the step's own checkbox changes it for that visit only.
     */
    onlySolutionsWithTables: 'schema.onlySolutionsWithTables',
} as const;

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
