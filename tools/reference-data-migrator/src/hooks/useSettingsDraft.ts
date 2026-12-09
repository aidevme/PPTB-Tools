import { useEffect, useState } from 'react';
import { toolConfigEquals, type GeneralSettings, type ImportSettings, type ToolConfig } from '../config';

/** Options for {@link useSettingsDraft}. */
export interface UseSettingsDraftOptions {
    /** Whether the Settings panel is open; the draft starts from the saved settings every time it opens. */
    open: boolean;
    /** The saved settings. */
    settings: ToolConfig;
    /** Saves the settings; rejects when saving fails. */
    onSave: (settings: ToolConfig) => Promise<void>;
}

/** What {@link useSettingsDraft} returns. */
export interface SettingsDraft {
    /** The values the panel shows, including changes that aren't saved yet. */
    draft: ToolConfig;
    /** True while the draft differs from the saved settings: **Save** is enabled. */
    dirty: boolean;
    /** True while a save is running. */
    saving: boolean;
    /** Why the last save failed, or `null`. */
    saveError: string | null;
    /** Changes General settings in the draft. */
    updateGeneral: (change: Partial<GeneralSettings>) => void;
    /** Changes Import settings in the draft. */
    updateImport: (change: Partial<ImportSettings>) => void;
    /** Saves the draft; on failure the panel stays as it is and shows {@link SettingsDraft.saveError}. */
    save: () => Promise<void>;
}

/**
 * The Settings panel's draft: edits are made on a copy of the saved settings, which goes back to them every time
 * the panel opens (so closing discards unsaved changes) and is stored only by `save`.
 *
 * @param options - Whether the panel is open, the saved settings and how to save them.
 * @returns The draft, its state and the functions that change and save it.
 */
export function useSettingsDraft({ open, settings, onSave }: UseSettingsDraftOptions): SettingsDraft {
    const [draft, setDraft] = useState<ToolConfig>(settings);
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);

    // Start every visit from the saved values (and pick them up when they finish loading).
    useEffect(() => {
        if (open) {
            setDraft(settings);
            setSaveError(null);
        }
    }, [open, settings]);

    const save = async () => {
        setSaving(true);
        setSaveError(null);
        try {
            await onSave(draft);
        } catch (error) {
            setSaveError(error instanceof Error ? error.message : String(error));
        } finally {
            setSaving(false);
        }
    };

    return {
        draft,
        dirty: !toolConfigEquals(draft, settings),
        saving,
        saveError,
        updateGeneral: (change) => setDraft((current) => ({ ...current, general: { ...current.general, ...change } })),
        updateImport: (change) => setDraft((current) => ({ ...current, import: { ...current.import, ...change } })),
        save,
    };
}
