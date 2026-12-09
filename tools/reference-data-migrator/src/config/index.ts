/**
 * The tool's own configuration: the Settings panel's values, with their defaults, normalization and comparison.
 * Pure TS: no React, no PPTB. Reading and writing the stored values is done by `services/settingsService.ts`.
 */
import type { UserMode } from '../core';
import defaults from './reference-data-migrator-config.json';

/** Settings on the Settings panel's **Scheme** tab. */
export interface GeneralSettings {
    /** Whether the Tables step in Create schema starts with its solution list filtered to solutions with tables. */
    onlySolutionsWithTables: boolean;
}

/** Settings on the Settings panel's **Import** tab. */
export interface ImportSettings {
    /**
     * The choice the Users step in Import data starts with: map every user to the user running the import (`me`), or
     * keep the users from the file where the target has them (`keep`).
     */
    userMode: UserMode;
}

/** The tool's settings, saved as one value in PPTB's tool settings. */
export interface ToolConfig {
    general: GeneralSettings;
    import: ImportSettings;
}

/** The tool's own defaults, used when the bundled JSON doesn't set a value. */
const BUILT_IN_GENERAL_SETTINGS: GeneralSettings = {
    onlySolutionsWithTables: false,
};

/** The tool's own Import defaults, used when the bundled JSON doesn't set a value. */
const BUILT_IN_IMPORT_SETTINGS: ImportSettings = {
    userMode: 'me',
};

/**
 * Each value from `value` when it has the right type, else from `fallback`; unknown keys are dropped.
 *
 * @param value - The stored or bundled `general` value (any shape).
 * @param fallback - The values to use where `value` has none of the right type.
 * @returns Complete General settings.
 */
function normalizeGeneralSettings(value: unknown, fallback: GeneralSettings): GeneralSettings {
    const v = (value && typeof value === 'object' ? value : {}) as Partial<Record<keyof GeneralSettings, unknown>>;
    return {
        onlySolutionsWithTables: typeof v.onlySolutionsWithTables === 'boolean' ? v.onlySolutionsWithTables : fallback.onlySolutionsWithTables,
    };
}

/**
 * Each value from `value` when it's valid, else from `fallback`; unknown keys are dropped.
 *
 * @param value - The stored or bundled `import` value (any shape).
 * @param fallback - The values to use where `value` has none that's valid.
 * @returns Complete Import settings.
 */
function normalizeImportSettings(value: unknown, fallback: ImportSettings): ImportSettings {
    const v = (value && typeof value === 'object' ? value : {}) as Partial<Record<keyof ImportSettings, unknown>>;
    return {
        userMode: v.userMode === 'me' || v.userMode === 'keep' ? v.userMode : fallback.userMode,
    };
}

/**
 * The default settings, from `reference-data-migrator-config.json`, built into the bundle. Values the user saves in
 * the Settings panel are stored in PPTB's tool settings and applied on top with {@link mergeToolConfig}.
 */
export const toolConfig: ToolConfig = {
    general: normalizeGeneralSettings(defaults.general, BUILT_IN_GENERAL_SETTINGS),
    import: normalizeImportSettings(defaults.import, BUILT_IN_IMPORT_SETTINGS),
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
        general: normalizeGeneralSettings(values.general, toolConfig.general),
        import: normalizeImportSettings(values.import, toolConfig.import),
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
