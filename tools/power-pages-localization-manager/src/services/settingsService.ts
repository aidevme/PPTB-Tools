import { mergeToolConfig, type ToolConfig } from '../config';

/**
 * Builds the tool-settings key that remembers the selected site for a connection.
 *
 * @param connectionId - The PPTB connection id.
 * @returns The key, `site.lastSelected.<connectionId>`.
 */
export function lastSiteKey(connectionId: string): string {
    return `site.lastSelected.${connectionId}`;
}

/**
 * Reads the last selected site for a connection.
 *
 * @param connectionId - The PPTB connection id.
 * @returns The site id, or `null`.
 */
export async function readLastSite(connectionId: string): Promise<string | null> {
    if (!window.toolboxAPI?.settings) return null;
    try {
        const value: unknown = await window.toolboxAPI.settings.get(lastSiteKey(connectionId));
        return typeof value === 'string' && value ? value : null;
    } catch (error) {
        console.error('Error reading the last selected site:', error);
        return null;
    }
}

/**
 * Remembers the selected site for a connection.
 *
 * @param connectionId - The PPTB connection id.
 * @param siteId - The selected site id.
 */
export async function saveLastSite(connectionId: string, siteId: string): Promise<void> {
    if (!window.toolboxAPI?.settings) return;
    try {
        await window.toolboxAPI.settings.set(lastSiteKey(connectionId), siteId);
    } catch (error) {
        console.error('Error saving the last selected site:', error);
    }
}

/** The key the Settings panel's values are stored under, as one {@link ToolConfig}. */
export const TOOL_CONFIG_KEY = 'toolConfig';

/** Where earlier versions stored the translation service and the Azure AI Translator connection, one key each. */
const LEGACY_TRANSLATION_PROVIDER_KEY = 'translation.provider';
const LEGACY_AZURE_TRANSLATOR_KEY = 'translation.azure';

/**
 * Reads the Settings panel's values: the bundled defaults with the stored values applied. When nothing is stored
 * under {@link TOOL_CONFIG_KEY} yet, the values earlier versions saved under their own keys are carried over.
 *
 * @returns The settings; the defaults outside PPTB or when reading fails (the failure is logged).
 */
export async function loadToolConfig(): Promise<ToolConfig> {
    const api = window.toolboxAPI?.settings;
    if (!api) return mergeToolConfig(undefined);
    try {
        const stored: unknown = await api.get(TOOL_CONFIG_KEY);
        if (stored !== undefined && stored !== null) return mergeToolConfig(stored);
        const [provider, azure] = await Promise.all([api.get(LEGACY_TRANSLATION_PROVIDER_KEY), api.get(LEGACY_AZURE_TRANSLATOR_KEY)]);
        return mergeToolConfig({ connectedServices: { provider, azure } });
    } catch (error) {
        console.error('Error reading the settings:', error);
        return mergeToolConfig(undefined);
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
