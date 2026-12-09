import { useCallback, useEffect, useState } from 'react';
import { mergeToolConfig, toolConfig, type ToolConfig } from '../config';
import { loadToolConfig, saveToolConfig } from '../services';

/** What {@link useToolSettings} returns. */
export interface ToolSettings {
    /** The saved settings; the bundled defaults until the stored values have been read. */
    toolSettings: ToolConfig;
    /**
     * Saves new settings (normalized like on load) and makes them the current ones.
     *
     * @throws When saving fails; the current settings stay as they were.
     */
    saveToolSettings: (next: ToolConfig) => Promise<void>;
}

/**
 * The tool's settings, the one copy the whole tool reads: used once, in `App`, which passes them down. Reads the
 * stored values on mount and saves changes through PPTB's tool settings.
 *
 * @returns The saved settings and the function that saves new ones.
 */
export function useToolSettings(): ToolSettings {
    const [toolSettings, setToolSettings] = useState<ToolConfig>(toolConfig);

    useEffect(() => {
        let cancelled = false;
        void loadToolConfig().then((loaded) => {
            if (!cancelled) setToolSettings(loaded);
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

    return { toolSettings, saveToolSettings };
}
