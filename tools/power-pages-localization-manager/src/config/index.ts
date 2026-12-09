/**
 * The tool's own configuration: the Settings panel's values, with their defaults, normalization and comparison.
 * Pure TS: no React, no PPTB. Reading and writing the stored values is done by `services/settingsService.ts`.
 */
import type { TranslationProvider } from '../types';
import defaults from './power-pages-localization-manager-config.json';

/** The machine translation services, in the order the settings list them, with their names. */
export const TRANSLATION_PROVIDERS: readonly { value: TranslationProvider; label: string }[] = [
    { value: 'azure', label: 'Azure AI Translator' },
    { value: 'deepl', label: 'DeepL' },
    { value: 'google', label: 'Google Cloud Translation' },
    { value: 'amazon', label: 'Amazon Translate' },
    { value: 'custom', label: 'Custom' },
];

/** The Azure AI Translator connection, as entered in the settings' Connected Services tab. */
export interface AzureTranslatorSettings {
    /** The Text Translation endpoint, for example `https://api.cognitive.microsofttranslator.com`. */
    endpoint: string;
    /** The resource's region, for example `westeurope`; empty for a single-service global resource. */
    region: string;
    /** A key of the resource. Stored unencrypted in the PPTB tool settings. */
    key: string;
}

/** Settings on the Settings panel's **Connected Services** tab. */
export interface ConnectedServicesSettings {
    /** The machine translation service. */
    provider: TranslationProvider;
    /** The Azure AI Translator connection. */
    azure: AzureTranslatorSettings;
}

/** The tool's settings, saved as one value in PPTB's tool settings. */
export interface ToolConfig {
    connectedServices: ConnectedServicesSettings;
}

/** The tool's own defaults, used when the bundled JSON doesn't set a value: Azure, the global endpoint, no key. */
const BUILT_IN_CONNECTED_SERVICES: ConnectedServicesSettings = {
    provider: 'azure',
    azure: { endpoint: 'https://api.cognitive.microsofttranslator.com', region: '', key: '' },
};

/** A trimmed string from `value` when it's a string, else `fallback`. */
function text(value: unknown, fallback: string): string {
    return typeof value === 'string' ? value.trim() : fallback;
}

/**
 * Each value from `value` when it has the right type, else from `fallback`; unknown keys are dropped. The provider
 * must be one of {@link TRANSLATION_PROVIDERS}, the strings are trimmed, and a blank endpoint uses the fallback's.
 *
 * @param value - The stored or bundled `connectedServices` value (any shape).
 * @param fallback - The values to use where `value` has none of the right type.
 * @returns Complete Connected Services settings.
 */
function normalizeConnectedServices(value: unknown, fallback: ConnectedServicesSettings): ConnectedServicesSettings {
    const v = (value && typeof value === 'object' ? value : {}) as Partial<Record<keyof ConnectedServicesSettings, unknown>>;
    const azure = (v.azure && typeof v.azure === 'object' ? v.azure : {}) as Partial<Record<keyof AzureTranslatorSettings, unknown>>;
    return {
        provider: TRANSLATION_PROVIDERS.find((candidate) => candidate.value === v.provider)?.value ?? fallback.provider,
        azure: {
            endpoint: text(azure.endpoint, fallback.azure.endpoint) || fallback.azure.endpoint,
            region: text(azure.region, fallback.azure.region),
            key: text(azure.key, fallback.azure.key),
        },
    };
}

/**
 * The default settings, from `power-pages-localization-manager-config.json`, built into the bundle. Values the user
 * saves in the Settings panel are stored in PPTB's tool settings and applied on top with {@link mergeToolConfig}.
 */
export const toolConfig: ToolConfig = {
    connectedServices: normalizeConnectedServices(defaults.connectedServices, BUILT_IN_CONNECTED_SERVICES),
};

/**
 * Applies stored values on top of the defaults, key by key. A value of the wrong type falls back to the default,
 * and keys the tool doesn't know are dropped, so settings saved by older or newer versions still load.
 *
 * @param saved - What PPTB returned for the settings (`undefined` when nothing is stored).
 * @returns Complete settings, with their keys always in the same order (which {@link toolConfigEquals} relies on).
 */
export function mergeToolConfig(saved: unknown): ToolConfig {
    const values = (saved && typeof saved === 'object' ? saved : {}) as Partial<Record<keyof ToolConfig, unknown>>;
    return {
        connectedServices: normalizeConnectedServices(values.connectedServices, toolConfig.connectedServices),
    };
}

/**
 * Whether two settings hold the same values.
 *
 * @remarks Compares their JSON text, so both must come from {@link mergeToolConfig}, {@link toolConfig} or a spread
 * of one of them, which keep the keys in the same order.
 *
 * @param a - One settings value.
 * @param b - The other.
 * @returns True when they're equal.
 */
export function toolConfigEquals(a: ToolConfig, b: ToolConfig): boolean {
    return JSON.stringify(a) === JSON.stringify(b);
}
