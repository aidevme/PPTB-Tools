import { useEffect, useState } from 'react';
import { toolConfigEquals, type ConnectedServicesSettings, type ToolConfig } from '../config';
import { notify } from '../services';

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
    /** True while the draft differs from the saved settings: the panel shows **Save**. */
    dirty: boolean;
    /** True while a save is running. */
    saving: boolean;
    /** Changes the Connected Services settings in the draft (not saved until {@link SettingsDraft.save}). */
    updateConnectedServices: (update: (current: ConnectedServicesSettings) => ConnectedServicesSettings) => void;
    /** Saves the draft; reports the outcome in a notification, and keeps the draft when saving fails. */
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

    // Start every visit from the saved values (and pick them up when they finish loading or are saved).
    useEffect(() => {
        if (open) setDraft(settings);
    }, [open, settings]);

    const save = async () => {
        setSaving(true);
        try {
            await onSave(draft);
            notify('success', 'Settings saved', 'The settings were saved.');
        } catch (error) {
            console.error('Error saving the settings:', error);
            notify('error', "Settings weren't saved", error instanceof Error ? error.message : String(error));
        } finally {
            setSaving(false);
        }
    };

    return {
        draft,
        dirty: !toolConfigEquals(draft, settings),
        saving,
        updateConnectedServices: (update) => setDraft((current) => ({ ...current, connectedServices: update(current.connectedServices) })),
        save,
    };
}
