import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toFriendlyMessage } from '../core/errors';
import { withBaseLanguageNames } from '../core/languages';
import { loadSiteLanguages, loadSnippets, notify } from '../services';
import type { ContentSnippet, Site, SiteLanguage } from '../types';
import type { LoadStatus } from './useEnvironmentLanguages';

/** What {@link useSiteContent} returns. */
export interface SiteContentState {
    status: LoadStatus;
    siteLanguages: SiteLanguage[];
    snippets: ContentSnippet[];
    error: string | null;
    /** Reloads the site languages and snippets. */
    reload: () => Promise<void>;
}

/**
 * Loads the languages and content snippets of the selected site (FR-21, FR-30). The site languages are named in the
 * environment's base language (for example `Chinese (China)`, not `中文(中国)`).
 *
 * @param site - The selected site, or `null`.
 * @param baseLanguageCode - The culture code of the environment's base language; until it's known, the site
 *   languages keep their own names.
 * @returns The load state, the data and a `reload` callback.
 */
export function useSiteContent(site: Site | null, baseLanguageCode: string | null = null): SiteContentState {
    const [status, setStatus] = useState<LoadStatus>('idle');
    const [siteLanguages, setSiteLanguages] = useState<SiteLanguage[]>([]);
    const [snippets, setSnippets] = useState<ContentSnippet[]>([]);
    const [error, setError] = useState<string | null>(null);
    const requestId = useRef(0);
    const siteId = site?.id ?? null;

    const load = useCallback(
        async (clear: boolean) => {
            const id = ++requestId.current;
            setError(null);
            if (clear) {
                setSiteLanguages([]);
                setSnippets([]);
            }
            if (!siteId) {
                setStatus('idle');
                return;
            }
            setStatus('loading');
            try {
                const [languages, records] = await Promise.all([loadSiteLanguages(siteId), loadSnippets(siteId)]);
                if (id !== requestId.current) return;
                setSiteLanguages(languages);
                setSnippets(records);
                setStatus('loaded');
            } catch (caught) {
                if (id !== requestId.current) return;
                console.error('Error loading the site content snippets:', caught);
                const message = toFriendlyMessage(caught);
                setError(message);
                setStatus('error');
                notify('error', "Couldn't load the content snippets", message);
            }
        },
        [siteId],
    );

    useEffect(() => {
        void load(true);
    }, [load]);

    // Site languages named in the environment's base language, not in their own.
    const namedLanguages = useMemo(() => withBaseLanguageNames(siteLanguages, baseLanguageCode), [siteLanguages, baseLanguageCode]);

    return { status, siteLanguages: namedLanguages, snippets, error, reload: () => load(false) };
}
