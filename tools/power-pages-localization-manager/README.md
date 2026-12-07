# Power Pages Localization Manager

A [Power Platform ToolBox (PPTB)](https://www.powerplatformtoolbox.com/) tool for localizing Power Pages sites.
It shows the languages enabled in the connected Dataverse environment and lets you manage the content snippets of
a site: list them with their translation status per site language, create new snippets, update existing ones, and
translate them into the site's other languages.

The functional design is in [FUNCTIONAL-DESIGN.md](FUNCTIONAL-DESIGN.md).

**Status:** version 0.1.0, in development. Builds and passes its unit tests; **not yet tested live in PPTB**.

## Features

- **Environment languages:** the languages enabled (provisioned) in the environment, with the base language marked,
  loaded as soon as the tool opens and reloaded when the PPTB connection changes, each with its country's flag. Shown as tiles, or as a table
  you sort by clicking the Language, Code or LCID header.
- **Portal details (site selection):** shown after Environment languages. A **Site** dropdown of the Power Pages sites
  on the enhanced data model (`mspp_website`; the last selected site is remembered per connection), then the site's
  **Data Model**, read-only, from its site record (`powerpagesite.datamodelversion`: 1.x Standard, 2.x such as `2.0` Enhanced,
  otherwise Unknown), and its default language, active language count, website id and website URL (from
  `mspp_primarydomainname`, opened in a new window). Portal languages and Content snippets show the site selected
  here. A site on the standard data model (`adx_*` tables) isn't supported yet: a message is shown and the other
  cards stay empty.
- **Portal languages (preview, placeholder):** the selected site's languages and the environment languages it doesn't
  use yet. Adding a language to a site isn't implemented: the Add buttons are disabled and nothing is written. Site languages are named in the environment's base language (for example "Chinese
  (China)" rather than "中文(中国)"), from their culture code.
- **Content snippet list, Records view (default):** one row per `mspp_contentsnippet` record with Name, Website,
  Content Snippet Language, Type, Value and Created On, like the Power Pages Management app. Every column sorts; the name opens
  the record's edit form and the language filters the list to that language. Search, type, language and inactive
  filters.
- **Content snippet list, Translation status view:** one row per snippet name, one status column per language
  (Translated, Missing, Inactive, or covered by the "All languages" version), with missing-translation filters and
  a missing count per language. The columns cover every environment language; the ones the site doesn't use are
  dimmed.
- **Both views:** every column header has a tooltip explaining it; the list is paged (10, 25, 50 or 100 rows per
  page) and rows can be checked; the footer shows the visible range and the number of checked rows.
- **Record page:** the snippet name in the Records view, **Edit** in the details panel, and **New** open the
  record form as a page in place of the list, with its own command bar: **Back**, **Save** (stays on the record),
  **Save & Close**, **New**, **Delete** (this record, after a confirmation) and **Refresh** (reloads the record).
  Back, New and Refresh ask before discarding unsaved changes. Going back returns to the list with its filters,
  sort, page and checked rows unchanged. When editing, a **Translations** section lists every active site language
  (and the "All languages" version, if any) with its status and value: **Open** shows another language version on
  the page (asking first when there are unsaved changes), and **Translate** opens the Translate dialog for a language
  with no version of its own.
- **Create:** a new snippet (name, display name, Text or HTML, language or "All languages", value), with a check
  against creating a second record for the same name and language.
- **Update:** display name, type and value of one language version, with a before/after diff and a check that
  nobody changed the record in the meantime. **Rename** renames every language version together.
- **HTML values:** HTML snippets have three tabs wherever a value is shown or edited: **Source** (the text as
  stored), **Formatted** (indented and colour-highlighted like a code editor, with line numbers; read-only, using
  js-beautify and Prism, so the stored value isn't changed) and **Preview** (rendered in a sandboxed frame).
- **Translate:** the source, with the target language and translation below it; creates the target language version or updates it.
  The target dropdown lists every language enabled in the environment; those the site doesn't have are greyed out,
  since a snippet's language must be one of the site's. The footer's split button switches between **Translate** (the
  default: one target language) and **Translate All** (a translation box for every site language the snippet has no
  version in yet). Clicking it machine-translates the source with **Azure Translator** into the box(es), keeping Liquid
  (`{{ }}`, `{% %}`) and HTML markup as they are; the user reviews the text, and **Save…** / **Save all…** writes it
  after a confirmation (Save all creates the missing versions one by one and stops at the first error). After a save the list is
  reloaded and its checked rows are cleared.
- **Translate multiple records:** for several checked snippets at once. Pick the target languages (all the site's other
  languages, or the Missing filter's one); each snippet gets a translation box for every chosen language it has no
  version in yet, prefilled with its source text. **Translate** machine-translates them all with Azure Translator (one
  request per snippet; a failed snippet is reported and the rest still translate), and **Save all…** creates every
  version after one confirmation that lists them, stopping at the first error. While it saves, the dialogs close and a
  full-screen spinner shows the snippet and language being created; after an error the dialog comes back with it. Existing versions aren't changed. Two tabs
  show the same translations: **Table View** (the default; one row per snippet and language, with the source and an
  editable translation) and **Cards View** (one card per snippet with full editors; each card collapses to its header
  with its chevron button, keeping what was typed).
- **Command bar:** **New**, **Delete** (the checked rows, after a confirmation that lists every record),
  **Refresh**, **Translate** (Translation status view; enabled when at least one row is checked: one row opens the
  Translate dialog, several the Translate multiple records dialog, preselecting the language of the Missing filter) and **Export to Excel** above the list.
- **Export to Excel:** saves the current view as an .xlsx workbook through PPTB's save dialog: the checked rows, or
  when none are checked every row matching the filters (all pages), in the list's sort order. The Records view
  exports name, display name, website, language, type, value, status, modified date and created date; the Translation status view
  exports the status per language. The header row is bold, frozen and filterable. Values longer than Excel's cell
  limit (32,767 characters) are cut and end with "…".

Only sites on the enhanced data model are supported. **Translate** in the Translate dialog sends the source text of
the snippet to Azure Translator (`api.cognitive.microsofttranslator.com`) and shows the machine translation for review;
nothing is saved until the user confirms. The Translator resource comes from the settings' Connected Services tab
(**Endpoint**, **Region**, **Key**); Translate needs a key saved there.
That tab's **Translation Services** dropdown lists Azure AI
Translator, DeepL, Google Cloud Translation, Amazon Translate and Custom; only Azure AI Translator is implemented, so
choosing another shows a warning and Translate keeps using Azure.

## What this tool changes

The environment languages section only reads data. The content snippets section writes to Dataverse only after
you confirm a dialog that names the site, the snippet and the language (for Delete, every record):

| Change | Table | When |
| --- | --- | --- |
| Creates a content snippet record | `mspp_contentsnippet` | **New snippet**, **Translate** into a language that has no version yet, **Translate All** (one record per missing site language), or **Save all** in Translate multiple records (one record per snippet and missing language) |
| Updates a content snippet record (display name, type, value) | `mspp_contentsnippet` | **Edit**, or **Translate** into a language that already has a version; only changed columns are sent |
| Updates the name of every language version of a snippet | `mspp_contentsnippet` | **Rename**, after a warning that templates referencing the old name stop working; the dialog lists every record |
| **Deletes** content snippet records (permanent) | `mspp_contentsnippet` | **Delete** on the record page, for that record; or **Delete** in the list's command bar, for the checked rows: in the Records view the checked records, in the Translation status view every language version of the checked snippets. The confirmation lists every record; records are deleted one at a time and the delete stops at the first error |
| Remembers the selected site | PPTB tool settings (`site.lastSelected.<connectionId>`) | When you select a site |
| Remembers the translation service | PPTB tool settings (`translation.provider`) | When **Save** is clicked after choosing one in Settings, Connected Services, **Translation Services** |
| Remembers the Azure AI Translator connection (endpoint, region, **key, unencrypted**) | PPTB tool settings (`translation.azure`) | When **Save** is clicked in the settings panel (it appears once a value was changed) |
| Writes an Excel workbook (.xlsx) | The file you pick in PPTB's save dialog | **Export to Excel**; cancelling the dialog writes nothing |

Nothing is written when the tool loads; records are deleted only through **Delete** and its confirmation, and the tool never deactivates records. Changes appear on the
live site after the site's server-side cache refreshes.

## Development

Run these from this folder:

```bash
npm install
npm run dev       # Vite dev server in a browser tab (the PPTB APIs are absent, so the tool shows a notice)
npm run build     # tsc typecheck + vite build -> dist/ (single IIFE bundle)
npm run watch     # rebuild dist/ on change
npm test          # vitest: the pure logic in src/core
npm run lint:tsdoc
npm run validate  # pptb-validate
```

To test inside PPTB: build, enable the Debug Menu in PPTB Settings, use Debug → Browse to load this folder, connect
to a Dataverse environment, and reopen the tool tab after each rebuild.

### Structure

```text
src/
├── main.tsx         # FluentProvider following the PPTB theme; renders components/apps/App.tsx
├── core/            # pure TypeScript: grouping, statuses, filters, validation, diff, error messages
├── services/        # dataverseAPI / toolboxAPI adapters: languages, sites, snippets, settings, notifications
├── hooks/           # state: connection, environment languages, sites, site content, snippet actions, theme
├── components/      # apps/App.tsx wires the hooks; languages/, layout/, snippets/ and shared/ are presentational
├── styles/          # one makeStyles hook file per component
└── types/
test/                # vitest for src/core
```

### Data sources

| Data | Source |
| --- | --- |
| Enabled languages | `RetrieveProvisionedLanguages` function |
| Base language | `organization.languagecode` |
| Language names | `languagelocale` (`localeid`, `name`, `code`) |
| Sites | `mspp_website` (`mspp_websiteid`, `mspp_name`, `mspp_defaultlanguage`) |
| Site languages | `mspp_websitelanguage`, filtered on `mspp_websiteid` |
| Content snippets | `mspp_contentsnippet`, filtered on `mspp_websiteid` |
| File type icons (snippet types, Export to Excel) | `@fluentui/react-icons-file-type`, images from `https://res.cdn.office.net` (an optional `img-src` CSP exception) |
| Language flags | [Flagpedia](https://flagpedia.net/download/api) flag CDN, `https://flagcdn.com/<country>.svg`, from the culture code's country (an optional `img-src` CSP exception); languages without a country show their initials |

### To verify live

These assumptions come from the Dataverse reference documentation and still need a live PPTB test:

- The response shape of `dataverseAPI.execute` for `RetrieveProvisionedLanguages`.
- That the `mspp_*` virtual tables accept `$filter` on `_mspp_websiteid_value`, `@odata.bind` on create, and
  `dataverseAPI.retrieve` for the concurrency check.
- Whether `dataverseAPI.queryData` passes `@odata.nextLink` through (sites with more than 5,000 snippet records).
- How long a change takes to appear on the live site.
- That `toolboxAPI.fileSystem.saveFile` writes the workbook's binary content (a `Uint8Array`) unchanged.
