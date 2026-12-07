import type { EnvironmentLanguagesState } from '../../hooks';
import { EnvironmentLanguagesCard } from '../languages/EnvironmentLanguagesCard';

/** Props for {@link EnvironmentLanguagesApp}. */
export interface EnvironmentLanguagesAppProps {
    /**
     * State from `useEnvironmentLanguages`. `App` loads it, because the content snippets section also uses the
     * environment languages (the status columns and the base language).
     */
    state: EnvironmentLanguagesState;
}

/**
 * The Environment languages section: the languages enabled in the connected environment, as tiles
 * (`LanguageTile`) or a sortable table, in `EnvironmentLanguagesCard`. The entry point `App` renders for this
 * section, like `ContentSnippetApp` for the content snippet record page.
 */
export function EnvironmentLanguagesApp({ state }: EnvironmentLanguagesAppProps) {
    return <EnvironmentLanguagesCard state={state} />;
}
