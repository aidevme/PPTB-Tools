import { describe, expect, it } from 'vitest';
import { dataModelOf, isHttpsUrl, siteUrl } from '../src/core';

describe('siteUrl', () => {
    it('adds https:// to a bare domain', () => {
        expect(siteUrl('contoso.powerappsportals.com')).toBe('https://contoso.powerappsportals.com');
    });

    it('keeps an http or https URL', () => {
        expect(siteUrl('https://contoso.powerappsportals.com/')).toBe('https://contoso.powerappsportals.com');
        expect(siteUrl('http://localhost:8080')).toBe('http://localhost:8080');
    });

    it('returns null for empty values and other schemes', () => {
        expect(siteUrl(null)).toBeNull();
        expect(siteUrl('  ')).toBeNull();
        expect(siteUrl('javascript:alert(1)')).toBeNull();
    });
});

describe('dataModelOf', () => {
    it('maps 1 to standard and 2 to enhanced', () => {
        expect(dataModelOf('1')).toBe('standard');
        expect(dataModelOf('2')).toBe('enhanced');
        expect(dataModelOf(2)).toBe('enhanced');
    });

    it('reads the major version of dotted values', () => {
        expect(dataModelOf('2.0')).toBe('enhanced');
        expect(dataModelOf('1.0')).toBe('standard');
    });

    it('returns null for missing or unknown values', () => {
        expect(dataModelOf(null)).toBeNull();
        expect(dataModelOf('')).toBeNull();
        expect(dataModelOf('3')).toBeNull();
        expect(dataModelOf('3.0')).toBeNull();
        expect(dataModelOf('v2')).toBeNull();
    });
});

describe('isHttpsUrl', () => {
    it('accepts https URLs only', () => {
        expect(isHttpsUrl('https://api.cognitive.microsofttranslator.com')).toBe(true);
        expect(isHttpsUrl(' https://x.cognitiveservices.azure.com/ ')).toBe(true);
        expect(isHttpsUrl('http://localhost')).toBe(false);
        expect(isHttpsUrl('api.cognitive.microsofttranslator.com')).toBe(false);
        expect(isHttpsUrl('')).toBe(false);
    });
});
