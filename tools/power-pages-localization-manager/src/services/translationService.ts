import { protectLiquid, restoreLiquid } from '../core/liquid';
import { loadToolConfig } from './settingsService';

/** The global Azure Translator endpoint (Text translation v3.0). */
export const TRANSLATOR_ENDPOINT = 'https://api.cognitive.microsofttranslator.com';

/** The most characters one Translate request may hold, counted once per target language. */
export const TRANSLATOR_MAX_REQUEST_CHARACTERS = 50_000;

/** How to reach the user's Azure Translator resource. */
export interface TranslatorCredentials {
    /** A key of the Translator resource (Azure portal, Keys and Endpoint). */
    key: string;
    /**
     * The resource's region, for example `westeurope`. Required for regional and multi-service resources; leave it
     * empty for a single-service global resource.
     */
    region?: string;
    /** The Text Translation endpoint; defaults to {@link TRANSLATOR_ENDPOINT}. */
    endpoint?: string;
}

/** The options of {@link translateTexts}. */
export interface TranslateOptions {
    /** The source language as a Translator code, for example `en`; omitted to let Translator detect it. */
    from?: string;
    /** The target languages as Translator codes, for example `['fr', 'zh-Hans']`. */
    to: readonly string[];
    /** `html` keeps the markup (and leaves `class="notranslate"` content untranslated); default `plain`. */
    textType?: 'plain' | 'html';
}

/** One text's translations, by target language code (as given in {@link TranslateOptions.to}). */
export type Translations = Record<string, string>;

/**
 * Maps a culture code, as Dataverse and Power Pages use it (for example `zh-CN` or `pt-BR`), to the language code
 * Azure Translator expects (`zh-Hans`, `pt`). Most languages use the language part alone; the exceptions are the
 * languages Translator splits by script or region.
 *
 * @param cultureCode - The culture code, for example `fr-FR`.
 * @returns The Translator code; `null` for an empty value. Check unusual languages against {@link getTranslatorLanguages}.
 */
export function toTranslatorLanguage(cultureCode: string | null | undefined): string | null {
    const code = cultureCode?.trim().toLowerCase();
    if (!code) return null;
    const exact: Record<string, string> = {
        'zh-cn': 'zh-Hans',
        'zh-sg': 'zh-Hans',
        'zh-hans': 'zh-Hans',
        'zh-tw': 'zh-Hant',
        'zh-hk': 'zh-Hant',
        'zh-mo': 'zh-Hant',
        'zh-hant': 'zh-Hant',
        'pt-pt': 'pt-pt',
        'fr-ca': 'fr-ca',
        'nb-no': 'nb',
        'no-no': 'nb',
        'nn-no': 'nb',
    };
    if (exact[code]) return exact[code];
    if (code.startsWith('sr-latn')) return 'sr-Latn';
    if (code.startsWith('sr-cyrl')) return 'sr-Cyrl';
    if (code.startsWith('mn-')) return 'mn-Cyrl';
    return code.split('-')[0];
}

/**
 * Lists the languages Azure Translator can translate into and from. Needs no key.
 *
 * @returns The Translator language codes, for example `fr` or `zh-Hans`, with their English names.
 * @throws When the request fails.
 */
export async function getTranslatorLanguages(): Promise<Record<string, string>> {
    const response = await fetch(`${TRANSLATOR_ENDPOINT}/languages?api-version=3.0&scope=translation`);
    if (!response.ok) throw new Error(await errorMessage(response));
    const body = (await response.json()) as { translation?: Record<string, { name?: string }> };
    const languages: Record<string, string> = {};
    for (const [code, language] of Object.entries(body.translation ?? {})) languages[code] = language.name ?? code;
    return languages;
}

/**
 * Translates texts into one or more languages with Azure Translator (Text translation v3.0, `POST /translate`).
 *
 * @remarks
 * This sends the texts to Azure, outside the Dataverse environment: only call it after the user has set up their own
 * Translator resource. It doesn't change any data; the caller shows the result for the user to review before saving.
 * Translator is billed per source character, for every target language. Liquid (`{{ }}`, `{% %}`) isn't protected:
 * wrap it in `<span class="notranslate">` with `textType: 'html'` first.
 *
 * @param texts - The texts to translate.
 * @param options - The source and target languages, and the text type.
 * @param credentials - The Translator resource's key, region and endpoint.
 * @returns For each text, in order, its translation per target language.
 * @throws When the key or targets are missing, the request is over {@link TRANSLATOR_MAX_REQUEST_CHARACTERS}, or
 * Translator rejects it (for example an invalid key, a wrong region, or an unsupported language).
 */
export async function translateTexts(
    texts: readonly string[],
    options: TranslateOptions,
    credentials: TranslatorCredentials,
): Promise<Translations[]> {
    if (!credentials.key.trim()) throw new Error('Azure Translator key is missing.');
    if (options.to.length === 0) throw new Error('No target language to translate into.');
    if (texts.length === 0) return [];
    const characters = texts.reduce((sum, text) => sum + text.length, 0) * options.to.length;
    if (characters > TRANSLATOR_MAX_REQUEST_CHARACTERS) {
        throw new Error(`Too much text for one translation request: ${characters} of ${TRANSLATOR_MAX_REQUEST_CHARACTERS} characters.`);
    }

    const params = new URLSearchParams({ 'api-version': '3.0', textType: options.textType ?? 'plain' });
    if (options.from) params.set('from', options.from);
    for (const language of options.to) params.append('to', language);

    const headers: Record<string, string> = {
        'Ocp-Apim-Subscription-Key': credentials.key.trim(),
        'Content-Type': 'application/json; charset=UTF-8',
    };
    if (credentials.region?.trim()) headers['Ocp-Apim-Subscription-Region'] = credentials.region.trim();

    const endpoint = (credentials.endpoint?.trim() || TRANSLATOR_ENDPOINT).replace(/\/+$/, '');
    const response = await fetch(`${endpoint}/translate?${params}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(texts.map((text) => ({ Text: text }))),
    });
    if (!response.ok) throw new Error(await errorMessage(response));

    const body = (await response.json()) as { translations?: { text?: string; to?: string }[] }[];
    return texts.map((_, index) => {
        const result: Translations = {};
        for (const translation of body[index]?.translations ?? []) {
            // Translator answers with the codes as requested, but match case-insensitively to be safe.
            const target = options.to.find((language) => language.toLowerCase() === translation.to?.toLowerCase());
            if (target) result[target] = translation.text ?? '';
        }
        return result;
    });
}

/**
 * Machine-translates one content snippet value into one or more languages with {@link translateTexts}, keeping its
 * Liquid (`{{ }}`, `{% %}`) and, for HTML snippets, its markup as they are.
 *
 * @param value - The snippet value.
 * @param isHtml - Whether the snippet type is HTML.
 * @param from - The source language as a culture code, for example `en-US`; `null` to let Translator detect it.
 * @param to - The target languages as culture codes, for example `['fr-FR', 'zh-CN']`.
 * @param credentials - The Translator resource; defaults to the one saved in the settings' Connected Services tab
 * (`connectedServices.azure` in the saved settings, {@link loadToolConfig}).
 * @returns The translation per target culture code, as given in `to`.
 * @throws As {@link translateTexts} does, when a culture code is empty, and when no key is saved in the settings.
 */
export async function translateSnippetValue(
    value: string,
    isHtml: boolean,
    from: string | null,
    to: readonly string[],
    credentials?: TranslatorCredentials,
): Promise<Translations> {
    const targets = to.map((code) => {
        const translator = toTranslatorLanguage(code);
        if (!translator) throw new Error('A target language has no language code.');
        return { code, translator };
    });
    if (!value.trim()) return Object.fromEntries(targets.map(({ code }) => [code, value]));
    const prepared = protectLiquid(value, isHtml);
    if (!credentials) {
        const saved = (await loadToolConfig()).connectedServices.azure;
        if (!saved.key) throw new Error('No Azure AI Translator key: add it in Settings, Connected Services.');
        credentials = saved;
    }
    const [result] = await translateTexts(
        [prepared.text],
        { from: toTranslatorLanguage(from) ?? undefined, to: [...new Set(targets.map(({ translator }) => translator))], textType: prepared.textType },
        credentials,
    );
    return Object.fromEntries(targets.map(({ code, translator }) => [code, restoreLiquid(result?.[translator] ?? '', value, isHtml)]));
}

/** Translator's error message (`{ error: { code, message } }`), or the HTTP status when there's none. */
async function errorMessage(response: Response): Promise<string> {
    try {
        const body = (await response.json()) as { error?: { code?: number; message?: string } };
        if (body.error?.message) return `Azure Translator: ${body.error.message} (${body.error.code ?? response.status})`;
    } catch {
        // Not JSON: fall back to the status.
    }
    return `Azure Translator: HTTP ${response.status} ${response.statusText}`.trim();
}
