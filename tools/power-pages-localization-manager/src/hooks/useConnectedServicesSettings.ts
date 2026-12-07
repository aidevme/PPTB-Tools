import { useEffect, useState } from 'react';
import {
    type AzureTranslatorSettings,
    DEFAULT_AZURE_TRANSLATOR,
    notify,
    readAzureTranslatorSettings,
    readTranslationProvider,
    saveAzureTranslatorSettings,
    saveTranslationProvider,
} from '../services';
import type { TranslationProvider } from '../types';

/** The settings of the Connected Services tab. */
export interface ConnectedServicesValues {
    /** The machine translation service. */
    provider: TranslationProvider;
    /** The Azure AI Translator connection. */
    azure: AzureTranslatorSettings;
}

/** What {@link useConnectedServicesSettings} returns. */
export interface ConnectedServicesSettingsState {
    /** The values being edited; `null` while they load. */
    draft: ConnectedServicesValues | null;
    /** Changes the values being edited (not saved until {@link ConnectedServicesSettingsState.save}). */
    setDraft: (update: (current: ConnectedServicesValues) => ConnectedServicesValues) => void;
    /** Whether the values being edited differ from the saved ones. */
    dirty: boolean;
    /** True while saving. */
    saving: boolean;
    /** Saves the values being edited to the tool settings; reports the outcome in a notification. */
    save: () => Promise<void>;
}

const same = (a: ConnectedServicesValues, b: ConnectedServicesValues) =>
    a.provider === b.provider && a.azure.endpoint === b.azure.endpoint && a.azure.region === b.azure.region && a.azure.key === b.azure.key;

/**
 * The Connected Services settings with explicit saving: loads the saved values each time the settings panel opens
 * (dropping unsaved edits), tracks whether they were changed, and saves them on request.
 *
 * @param open - Whether the settings panel is open.
 * @returns The values being edited, whether they changed, and a save action.
 */
export function useConnectedServicesSettings(open: boolean): ConnectedServicesSettingsState {
    const [saved, setSaved] = useState<ConnectedServicesValues | null>(null);
    const [draft, setDraftState] = useState<ConnectedServicesValues | null>(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!open) return;
        let cancelled = false;
        void Promise.all([readTranslationProvider(), readAzureTranslatorSettings()]).then(([provider, azure]) => {
            if (cancelled) return;
            const values = { provider, azure };
            setSaved(values);
            setDraftState(values);
        });
        return () => {
            cancelled = true;
        };
    }, [open]);

    const setDraft = (update: (current: ConnectedServicesValues) => ConnectedServicesValues) =>
        setDraftState((current) => (current ? update(current) : current));

    const save = async () => {
        if (!draft) return;
        setSaving(true);
        try {
            const azure = {
                endpoint: draft.azure.endpoint.trim() || DEFAULT_AZURE_TRANSLATOR.endpoint,
                region: draft.azure.region.trim(),
                key: draft.azure.key.trim(),
            };
            await Promise.all([saveTranslationProvider(draft.provider), saveAzureTranslatorSettings(azure)]);
            const values = { provider: draft.provider, azure };
            setSaved(values);
            setDraftState(values);
            notify('success', 'Settings saved', 'The connected services settings were saved.');
        } catch (error) {
            console.error('Error saving the connected services settings:', error);
            notify('error', "Settings weren't saved", error instanceof Error ? error.message : String(error));
        } finally {
            setSaving(false);
        }
    };

    return { draft, setDraft, dirty: saved !== null && draft !== null && !same(saved, draft), saving, save };
}
