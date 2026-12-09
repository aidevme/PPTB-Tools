import { useCallback, useEffect, useState } from 'react';
import { mergeToolConfig, toolConfig, type ToolConfig } from '../config';
import { loadToolConfig, saveToolConfig } from '../services';

/** What {@link useToolSettings} returns. */
export interface ToolSettings {
    /** The saved settings; the bundled defaults until the stored values have been read. */
    toolSettings: ToolConfig;
    /** True once the stored values have been read. */
    loaded: boolean;
    /**
     * Saves new settings (normalized like on load, so strings are trimmed and a blank endpoint becomes the default)
     * and makes them the current ones.
     *
     * @throws When saving fails; the current settings stay as they were.
     */
    saveToolSettings: (next: ToolConfig) => Promise<void>;
}

/**
 * The tool's settings, the copy the app keeps: used once, in `App`, which passes them to the Settings panel. Reads the
 * stored values on mount and saves changes through PPTB's tool settings.
 *
 * @returns The saved settings, whether they've loaded, and the function that saves new ones.
 */
export function useToolSettings(): ToolSettings {
    const [toolSettings, setToolSettings] = useState<ToolConfig>(toolConfig);
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        let cancelled = false;
        void loadToolConfig().then((stored) => {
            if (cancelled) return;
            setToolSettings(stored);
            setLoaded(true);
        });
        return () => {
            cancelled = true;
        };
    }, []);

    const saveToolSettings = useCallback(async (next: ToolConfig) => {
        const normalized = mergeToolConfig(next);
        await saveToolConfig(normalized);
        setToolSettings(normalized);
    }, []);

    return { toolSettings, loaded, saveToolSettings };
}
