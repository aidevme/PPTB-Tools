import { afterEach, describe, expect, it, vi } from 'vitest';
import { toTranslatorLanguage, translateTexts } from '../src/services/translationService';

describe('toTranslatorLanguage', () => {
    it('uses the language part for most languages', () => {
        expect(toTranslatorLanguage('fr-FR')).toBe('fr');
        expect(toTranslatorLanguage('de-DE')).toBe('de');
        expect(toTranslatorLanguage('pt-BR')).toBe('pt');
    });

    it('maps the languages Translator splits by script or region', () => {
        expect(toTranslatorLanguage('zh-CN')).toBe('zh-Hans');
        expect(toTranslatorLanguage('zh-TW')).toBe('zh-Hant');
        expect(toTranslatorLanguage('pt-PT')).toBe('pt-pt');
        expect(toTranslatorLanguage('fr-CA')).toBe('fr-ca');
        expect(toTranslatorLanguage('nb-NO')).toBe('nb');
        expect(toTranslatorLanguage('sr-Latn-RS')).toBe('sr-Latn');
    });

    it('returns null for empty values', () => {
        expect(toTranslatorLanguage(null)).toBeNull();
        expect(toTranslatorLanguage(' ')).toBeNull();
    });
});

describe('translateTexts', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('sends the texts with the key and region, and returns the translations per language', async () => {
        const fetchMock = vi.fn().mockResolvedValue(
            new Response(
                JSON.stringify([
                    {
                        translations: [
                            { text: 'Bonjour', to: 'fr' },
                            { text: '你好', to: 'zh-Hans' },
                        ],
                    },
                ]),
                { status: 200 },
            ),
        );
        vi.stubGlobal('fetch', fetchMock);

        const result = await translateTexts(['Hello'], { from: 'en', to: ['fr', 'zh-Hans'] }, { key: 'k', region: 'westeurope' });

        expect(result).toEqual([{ fr: 'Bonjour', 'zh-Hans': '你好' }]);
        const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
        expect(url).toContain('/translate?api-version=3.0&textType=plain&from=en&to=fr&to=zh-Hans');
        expect(init.headers).toMatchObject({ 'Ocp-Apim-Subscription-Key': 'k', 'Ocp-Apim-Subscription-Region': 'westeurope' });
        expect(init.body).toBe(JSON.stringify([{ Text: 'Hello' }]));
    });

    it("throws Translator's error message", async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: { code: 401000, message: 'Invalid key.' } }), { status: 401 })),
        );
        await expect(translateTexts(['Hello'], { to: ['fr'] }, { key: 'bad' })).rejects.toThrow('Azure Translator: Invalid key. (401000)');
    });

    it('rejects a missing key and an oversized request without calling Translator', async () => {
        const fetchMock = vi.fn();
        vi.stubGlobal('fetch', fetchMock);
        await expect(translateTexts(['Hello'], { to: ['fr'] }, { key: ' ' })).rejects.toThrow('key is missing');
        await expect(translateTexts(['x'.repeat(30_000)], { to: ['fr', 'de'] }, { key: 'k' })).rejects.toThrow('Too much text');
        expect(fetchMock).not.toHaveBeenCalled();
    });
});
