import type { LanguageColumn } from '../../types';

/**
 * Detailed description of a language status column for its header tooltip: what the column shows and what the user
 * can do in it.
 *
 * @param column - The language.
 * @returns The tooltip text.
 */
export function languageColumnDescription(column: LanguageColumn): string {
    const title = `${column.name} (${column.code}, LCID ${column.lcid})${column.isDefault ? ', the site’s default language' : ''}.`;
    switch (column.state) {
        case 'onSite':
            return `${title} The status of each snippet’s version in this language: Translated, Inactive, All languages (no version of its own, so the "All languages" version is used) or Missing. Click a Missing or All languages cell to translate.`;
        case 'notOnSite':
            return `${title} Enabled in the environment but not added to this site, so snippets can’t have a version in it. Add it as a site language in Power Pages to translate into it.`;
        case 'notEnabled':
            return `${title} A language of this site, but it isn’t enabled in this environment; an administrator enables languages in the Power Platform admin center. Statuses are still shown.`;
    }
}
