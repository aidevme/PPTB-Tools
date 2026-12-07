import type { TranslationProvider } from '../types';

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

/** The tool-settings key of the chosen machine translation service. */
export const TRANSLATION_PROVIDER_KEY = 'translation.provider';

/** The machine translation services, in the order the settings list them, with their names. */
export const TRANSLATION_PROVIDERS: readonly { value: TranslationProvider; label: string }[] = [
    { value: 'azure', label: 'Azure AI Translator' },
    { value: 'deepl', label: 'DeepL' },
    { value: 'google', label: 'Google Cloud Translation' },
    { value: 'amazon', label: 'Amazon Translate' },
    { value: 'custom', label: 'Custom' },
];

/**
 * Reads the chosen machine translation service.
 *
 * @returns The service; `azure` when none was chosen, the stored value is unknown, or settings aren't available.
 */
export async function readTranslationProvider(): Promise<TranslationProvider> {
    if (!window.toolboxAPI?.settings) return 'azure';
    try {
        const value: unknown = await window.toolboxAPI.settings.get(TRANSLATION_PROVIDER_KEY);
        return TRANSLATION_PROVIDERS.find((provider) => provider.value === value)?.value ?? 'azure';
    } catch (error) {
        console.error('Error reading the translation service:', error);
        return 'azure';
    }
}

/**
 * Remembers the chosen machine translation service.
 *
 * @param provider - The service.
 * @throws When PPTB can't save the setting.
 */
export async function saveTranslationProvider(provider: TranslationProvider): Promise<void> {
    if (!window.toolboxAPI?.settings) return;
    await window.toolboxAPI.settings.set(TRANSLATION_PROVIDER_KEY, provider);
}

/** The tool-settings key of the Azure AI Translator connection. */
export const AZURE_TRANSLATOR_KEY = 'translation.azure';

/** The Azure AI Translator connection, as entered in the settings' Connected Services tab. */
export interface AzureTranslatorSettings {
    /** The Text Translation endpoint, for example `https://api.cognitive.microsofttranslator.com`. */
    endpoint: string;
    /** The resource's region, for example `westeurope`; empty for a single-service global resource. */
    region: string;
    /** A key of the resource. Stored unencrypted in the PPTB tool settings. */
    key: string;
}

/** The default Azure AI Translator connection: the global endpoint, no region, no key. */
export const DEFAULT_AZURE_TRANSLATOR: AzureTranslatorSettings = {
    endpoint: 'https://api.cognitive.microsofttranslator.com',
    region: '',
    key: '',
};

/**
 * Reads the Azure AI Translator connection.
 *
 * @returns The saved values, each falling back to {@link DEFAULT_AZURE_TRANSLATOR}.
 */
export async function readAzureTranslatorSettings(): Promise<AzureTranslatorSettings> {
    if (!window.toolboxAPI?.settings) return DEFAULT_AZURE_TRANSLATOR;
    try {
        const value: unknown = await window.toolboxAPI.settings.get(AZURE_TRANSLATOR_KEY);
        const stored = (value && typeof value === 'object' ? value : {}) as Partial<Record<keyof AzureTranslatorSettings, unknown>>;
        const text = (field: keyof AzureTranslatorSettings) =>
            typeof stored[field] === 'string' ? (stored[field] as string) : DEFAULT_AZURE_TRANSLATOR[field];
        return { endpoint: text('endpoint') || DEFAULT_AZURE_TRANSLATOR.endpoint, region: text('region'), key: text('key') };
    } catch (error) {
        console.error('Error reading the Azure AI Translator settings:', error);
        return DEFAULT_AZURE_TRANSLATOR;
    }
}

/**
 * Saves the Azure AI Translator connection (trimmed).
 *
 * @param settings - The endpoint, region and key.
 * @throws When PPTB can't save the setting.
 */
export async function saveAzureTranslatorSettings(settings: AzureTranslatorSettings): Promise<void> {
    if (!window.toolboxAPI?.settings) return;
    await window.toolboxAPI.settings.set(AZURE_TRANSLATOR_KEY, {
        endpoint: settings.endpoint.trim(),
        region: settings.region.trim(),
        key: settings.key.trim(),
    });
}
