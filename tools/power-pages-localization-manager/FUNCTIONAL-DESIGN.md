# Power Pages Localization Manager: Functional Design

| Item | Value |
| --- | --- |
| Tool | Power Pages Localization Manager |
| Folder | `tools/power-pages-localization-manager/` |
| Host | Power Platform ToolBox (PPTB) |
| Status | Draft: phase 1 (environment languages), phase 2 (content snippets) |
| Last updated | 2026-12-05 |

## 1. Purpose

Power Pages sites can be published in several languages, but a site language can only use a language that is
enabled (provisioned) in the Dataverse environment behind it. Much of a site's translatable text lives in
**content snippets**: named pieces of text or HTML that templates reference by name, with one record per
language. Makers currently check enabled languages in the Power Platform admin center and edit snippets one
record at a time in the Power Pages Management app, with no overview of which snippets are missing a
translation.

The Power Pages Localization Manager is a PPTB tool that helps makers manage the localization of Power Pages
sites:

- **Phase 1:** read the languages enabled in the connected environment and show them on the main page as soon
  as the tool opens.
- **Phase 2:** list all content snippets (`mspp_contentsnippet`) of a site, and let the user create new
  snippets, update existing ones, and translate existing snippets into the site's other languages.

## 2. Users and goals

| User | Goal |
| --- | --- |
| Power Pages maker | See which languages the environment supports; find and fill in missing snippet translations |
| Functional consultant | Confirm an environment and site are ready for multilingual use; maintain snippet text |
| Translator (with maker access) | Translate snippets side by side with the source text, without the Management app |
| Administrator | Check the enabled languages of an environment without opening the admin center |

## 3. Scope

### In scope

| Phase | Feature |
| --- | --- |
| 1 | Read the enabled (provisioned) languages and the base language of the connected environment |
| 1 | Show them on the main page with loading, empty and error states; reload on demand and on connection change |
| 2 | Select a Power Pages site (enhanced data model) and read its site languages |
| 2 | List all content snippets of the site, with their translation status per site language |
| 2 | Create a new content snippet |
| 2 | Update an existing content snippet |
| 2 | Translate an existing content snippet into another site language (create the language version, or update it) |

### Out of scope

- Enabling or disabling languages in the environment (an administrator task in the Power Platform admin
  center), and adding or removing site languages.
- Deleting or deactivating content snippets.
- Sites on the **standard data model** (`adx_contentsnippet`); only enhanced data model sites (`mspp_*`
  tables) are supported.
- Machine translation (see [open questions](#12-open-questions)).
- Other localized site content (web pages, site markers, web templates, forms).
- Clearing the site's server-side cache.

## 4. Data sources

All calls go through the documented `window.dataverseAPI` against the primary connection; the tool never calls
Dataverse with its own token. Every API and table below is documented on Microsoft Learn.

### Phase 1 data: environment languages

| Data | Source | Notes |
| --- | --- | --- |
| Enabled languages (LCIDs) | `RetrieveProvisionedLanguages` function (unbound) | Returns `RetrieveProvisionedLanguages`, an array of LCIDs of the installed language packs that are enabled. Called with `dataverseAPI.execute({ operationName: "RetrieveProvisionedLanguages", operationType: "function" })`. |
| Base language | `organization` table, column `languagecode` | One row per environment. `dataverseAPI.queryData("organizations?$select=name,languagecode")`. |
| Language names and codes | `languagelocale` table: `localeid`, `name`, `code`, `language`, `region` | Queried once for the returned LCIDs, for example `languagelocale?$select=localeid,name,code,language,region&$filter=Microsoft.Dynamics.CRM.In(PropertyName='localeid',PropertyValues=['1033','1031'])`. |
| Environment name | `toolboxAPI.connections.getActiveConnection()` | `Connection.name` and `Connection.url`. |

`RetrieveProvisionedLanguages` and the `organization` query run in parallel; the `languagelocale` query follows,
because its filter needs the LCIDs.

### Phase 2 data: sites, site languages and content snippets

The enhanced data model exposes site configuration through virtual tables (`TableType: Virtual`).

| Data | Table | Columns used |
| --- | --- | --- |
| Sites | `mspp_website` | `mspp_websiteid`, `mspp_name` |
| Site languages | `mspp_websitelanguage` | `mspp_websitelanguageid`, `mspp_name`, `mspp_displayname`, `mspp_languagecode`, `mspp_lcid`, the site lookup |
| Content snippets | `mspp_contentsnippet` | See below |

`mspp_contentsnippet` columns (entity set `mspp_contentsnippets`, primary key `mspp_contentsnippetid`):

| Column | Type | Meaning in the tool |
| --- | --- | --- |
| `mspp_name` | Text, 100, required | The snippet name that templates reference. Language versions of one snippet share the name. |
| `mspp_display_name` | Text, 250 | Label shown in the editing UI. |
| `mspp_type` | Choice: `756150000` Text, `756150001` HTML | Decides whether the editor is plain text or HTML. |
| `mspp_value` | Multiline text, 1,048,576 | The snippet content: what gets translated. |
| `mspp_websiteid` | Lookup to `mspp_website`, required | The site the snippet belongs to. |
| `mspp_contentsnippetlanguageid` | Lookup to `mspp_websitelanguage` | The language version. Empty means the snippet isn't language specific. |
| `statecode` / `statuscode` | State: Active (0) / Inactive (1) | The list shows active snippets by default. |
| `mspp_modifiedon`, `mspp_modifiedby` | Date, lookup | Shown in the list and used for the conflict check. |

Reading: `dataverseAPI.queryData("mspp_contentsnippets?$select=...&$filter=_mspp_websiteid_value eq <siteId>")`,
paging through all results. Writing: `dataverseAPI.create("mspp_contentsnippet", record)` and
`dataverseAPI.update("mspp_contentsnippet", id, record)`, binding lookups with
`"mspp_websiteid@odata.bind": "/mspp_websites(<id>)"` and
`"mspp_contentsnippetlanguageid@odata.bind": "/mspp_websitelanguages(<id>)"`.

> To confirm during implementation, against live metadata: the response shape of `dataverseAPI.execute` for
> `RetrieveProvisionedLanguages`; the site lookup column on `mspp_websitelanguage`; that the `mspp_*` virtual
> tables accept `$filter` on lookups and `@odata.bind` on create; and how long a change takes to appear on the
> live site. Record the results in the tool's testing notes.

### Data model in the tool

```ts
interface EnvironmentLanguage {
  lcid: number;              // 1033
  code: string | null;       // "en-US", from languagelocale.code
  name: string | null;       // "English (United States)"
  isBase: boolean;           // lcid === organization.languagecode
}

interface SiteLanguage {
  id: string;                // mspp_websitelanguageid
  lcid: number;              // mspp_lcid
  code: string;              // mspp_languagecode, for example "en-US"
  displayName: string;       // mspp_displayname
}

interface ContentSnippet {
  id: string;                // mspp_contentsnippetid
  name: string;              // mspp_name
  displayName: string | null;
  type: "text" | "html";     // mspp_type
  value: string;             // mspp_value
  languageId: string | null; // mspp_contentsnippetlanguageid, null = not language specific
  isActive: boolean;
  modifiedOn: string;
}

/** One row of the snippet list: all language versions that share a name. */
interface SnippetGroup {
  name: string;
  neutral: ContentSnippet | null;               // the version without a language
  byLanguage: Map<string, ContentSnippet>;      // site language id -> version
  missingLanguages: SiteLanguage[];             // site languages with no version
}
```

## 5. Functional requirements

### Phase 1: environment languages

| ID | Requirement |
| --- | --- |
| FR-01 | When the tool opens with an active connection, it loads the environment's enabled languages without any user action. |
| FR-02 | The main page shows one row per enabled language: display name, culture code (for example `en-US`) and LCID (for example `1033`). |
| FR-03 | The base language is marked with a **Base** badge and listed first; the other languages are sorted by display name. |
| FR-04 | A summary above the list shows the environment name and the number of enabled languages. |
| FR-05 | A **Refresh** button reloads the list. |
| FR-06 | When the PPTB connection changes, the tool reloads everything for the new environment, or shows the no-connection state. |
| FR-07 | Without an active connection, the tool shows a message asking the user to connect, and makes no Dataverse call. |
| FR-08 | While loading, the list area shows a spinner and Refresh is disabled. |
| FR-09 | If a call fails, the page shows a plain-language error with **Try again**, and a PPTB notification is raised. |
| FR-10 | An LCID that can't be resolved still appears, with the text "Unknown language". |
| FR-11 | The tool follows the PPTB theme (light and dark). |

### Phase 2: site selection

| ID | Requirement |
| --- | --- |
| FR-20 | A **Site** dropdown lists the environment's Power Pages sites (`mspp_website`), sorted by name. With a single site, it's selected automatically. |
| FR-21 | After a site is selected, the tool loads its site languages and its content snippets. |
| FR-22 | The site languages are shown as chips next to the dropdown. A site language whose LCID isn't enabled in the environment gets a warning icon. |
| FR-23 | If the environment has no enhanced data model site, the Content snippets section shows: "No Power Pages sites on the enhanced data model were found in this environment." |
| FR-24 | The last selected site is remembered per environment (`toolboxAPI.settings`, key `site.lastSelected.<connectionId>`). |

### Phase 2: list content snippets

| ID | Requirement |
| --- | --- |
| FR-30 | The tool lists **all** content snippets of the selected site, loading every page of results. |
| FR-31 | Snippets are grouped by `mspp_name`: one row per name, with one status cell per site language and one for "All languages" (no language). |
| FR-32 | Each language cell shows **Translated** (a version exists), **Missing** (no version for that language), or **Inactive**. |
| FR-33 | Each row also shows the type (Text or HTML), the display name and the latest modified date across its versions. |
| FR-34 | A search box filters by name, display name and value (case insensitive). |
| FR-35 | Filters: **Missing translations only**, a language filter (rows missing that language), type (Text, HTML), and **Show inactive** (off by default). |
| FR-36 | A summary shows the number of snippet names, the number of records, and the number of missing translations per site language. |
| FR-37 | Columns are sortable by name, type and modified date. |
| FR-38 | Selecting a row opens the snippet detail panel, showing every language version's value. |
| FR-39 | The list is read-only until the user chooses an action; nothing is written on load. |

### Phase 2: create a content snippet

| ID | Requirement |
| --- | --- |
| FR-40 | **New snippet** opens a form with: Name (required, at most 100 characters), Display name (optional, at most 250), Type (Text or HTML, default Text), Language (a site language, or "All languages") and Value. |
| FR-41 | The website is always the selected site; the user can't pick another one in the form. |
| FR-42 | If a snippet with the same name and language already exists on the site, **Save** is blocked with a message offering to open the existing one. |
| FR-43 | If the name exists in other languages only, the form says so and suggests **Translate** instead, but still allows creating it. |
| FR-44 | Before saving, a confirmation dialog names the site, the snippet name, the language and the action: "Create content snippet 'Footer/Copyright' (German, de-DE) on site 'Contoso Portal'?" |
| FR-45 | After a successful create, the list refreshes, the new version is selected, and a success notification is shown. |

### Phase 2: update a content snippet

| ID | Requirement |
| --- | --- |
| FR-50 | In the detail panel, **Edit** on a language version makes its Display name, Type and Value editable. |
| FR-51 | The name is read-only by default. **Rename** is a separate action, because templates reference snippets by name: it warns that references stop working, and offers to rename every language version of the snippet together. |
| FR-52 | HTML snippets are edited in a code editor with a **Preview** tab; Text snippets in a multiline text box. |
| FR-53 | The confirmation dialog shows a before/after diff of the changed fields and names the site, snippet and language. |
| FR-54 | Before updating, the tool re-reads the record. If `mspp_modifiedon` changed since it was loaded, the update stops: "This snippet was changed by someone else. Reload to see the latest version." |
| FR-55 | **Cancel** or closing the panel with unsaved changes asks for confirmation before discarding them. |
| FR-56 | Only changed columns are sent in the update. |

### Phase 2: translate a content snippet

"Translate" means creating or updating the version of an existing snippet in another site language. The user
writes the translation; the tool doesn't translate automatically.

| ID | Requirement |
| --- | --- |
| FR-60 | **Translate** is available on a snippet row and in the detail panel, and from a **Missing** cell (which preselects that language). |
| FR-61 | The translate view has two panes: the **source** (read-only) and the **target** (editable). The user picks the source version (default: the base language version, then the "All languages" version) and the target site language. |
| FR-62 | If the target language has no version yet, the target is prefilled with the source value, and saving **creates** a record with the same `mspp_name`, `mspp_display_name`, `mspp_type` and site, and `mspp_contentsnippetlanguageid` set to the target language. |
| FR-63 | If the target language version exists, its value is loaded, and saving **updates** it (with the conflict check from FR-54). |
| FR-64 | Saving a new translation whose value is identical to the source asks: "The translation is the same as the source. Save it anyway?" |
| FR-65 | **Save and next** saves and moves to the next snippet that is missing the same target language, for working through a backlog. |
| FR-66 | The confirmation dialog names the site, snippet, target language and whether a record is created or updated. |
| FR-67 | For HTML snippets, both panes show the HTML source, with a rendered preview available for each. |

## 6. User interface

The main page has two sections: **Environment languages** (phase 1) at the top, collapsible once loaded, and
**Content snippets** (phase 2) below it.

### Main page layout

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ Power Pages Localization Manager                                [⟳ Refresh] │
│ Environment: Contoso Dev (contoso-dev.crm4.dynamics.com)                     │
├──────────────────────────────────────────────────────────────────────────────┤
│ ▾ Environment languages                                3 languages enabled   │
│   English (United States) [Base] en-US 1033 · German (Germany) de-DE 1031 ·  │
│   Hungarian (Hungary) hu-HU 1038                                             │
├──────────────────────────────────────────────────────────────────────────────┤
│ Content snippets                                                             │
│ Site: [Contoso Portal        ▾]   Site languages: (en-US) (de-DE) (hu-HU ⚠)  │
│ 84 snippets · 196 records · Missing: de-DE 12, hu-HU 31                      │
│ [🔍 Search            ] [☐ Missing only] [Language ▾] [Type ▾] [☐ Inactive]   │
│                                                         [+ New snippet]      │
│ ┌───────────────────────────┬──────┬──────┬───────┬───────┬───────┬────────┐ │
│ │ Name                      │ Type │ All  │ en-US │ de-DE │ hu-HU │Modified│ │
│ ├───────────────────────────┼──────┼──────┼───────┼───────┼───────┼────────┤ │
│ │ Footer/Copyright          │ HTML │  –   │  ✔    │  ✔    │ Missing│ 11/28 │ │
│ │ Header/Search/Placeholder │ Text │  –   │  ✔    │Missing│ Missing│ 11/02 │ │
│ │ Home/Hero/Title           │ Text │  ✔   │  –    │  –    │  –     │ 10/15 │ │
│ └───────────────────────────┴──────┴──────┴───────┴───────┴───────┴────────┘ │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Translate view

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ Translate: Header/Search/Placeholder (Text)                         [✕]     │
│ Source: [English (en-US) ▾]                Target: [German (de-DE) ▾] New    │
│ ┌──────────────────────────────────┐  ┌──────────────────────────────────┐   │
│ │ Search the site                  │  │ Website durchsuchen              │   │
│ │                                  │  │                                  │   │
│ └──────────────────────────────────┘  └──────────────────────────────────┘   │
│                                  [Cancel]  [Save]  [Save and next (11 left)] │
└──────────────────────────────────────────────────────────────────────────────┘
```

Built with Fluent UI v9: `Card` sections, `Dropdown` for site and languages, `DataGrid` for the snippet list,
`Badge` for statuses, `OverlayDrawer` for the detail panel and the translate view, `Dialog` for confirmations,
`Textarea` for Text values, `Spinner` while loading, and `MessageBar` for empty, no-connection, warning and error
states.

### States

| State | What the user sees |
| --- | --- |
| No connection | `MessageBar` (info): "Connect to a Dataverse environment in PPTB to get started." |
| Loading languages | Header, environment name, `Spinner` in the languages section, Refresh disabled. |
| Only the base language | Hint: "Only the base language is enabled. Enable more languages in the Power Platform admin center to localize a site." |
| No enhanced data model site | `MessageBar` (info) in the Content snippets section (FR-23). |
| No site selected | Content snippets section shows only the Site dropdown. |
| Loading snippets | `Spinner` in the grid; New snippet disabled. |
| Site with no snippets | "This site has no content snippets yet." with **New snippet**. |
| Filters match nothing | "No snippets match the filters." with **Clear filters**. |
| Saving | Buttons in the panel disabled, `Spinner` on Save. |
| Error | `MessageBar` (error) with the plain-language message and **Try again**. |

## 7. What this tool changes

The README's `## What this tool changes` section lists these, per the PPTB marketplace policy.

| Change | Table | When | Safeguard |
| --- | --- | --- | --- |
| Create a content snippet | `mspp_contentsnippet` (create) | **New snippet** or **Translate** to a language with no version, after confirmation | Confirmation names site, snippet, language; duplicate check (FR-42) |
| Update a content snippet | `mspp_contentsnippet` (update) | **Edit** or **Translate** to an existing version, after confirmation | Before/after diff; conflict check (FR-54); only changed columns sent |
| Rename a content snippet | `mspp_contentsnippet` (update `mspp_name`) | **Rename**, after a warning and confirmation | Lists every record that will be renamed |
| Remember the selected site | PPTB tool settings | When a site is selected | Local to PPTB; no Dataverse change |

Nothing is written on load, there is no bulk write without listing every affected record first, and the tool
never deletes records. Phase 1 is read-only.

## 8. Error handling

Each Dataverse call is wrapped in try/catch. The technical error goes to `console.error`; the user sees a plain
message on the page or in the panel, and in a `toolboxAPI.utils.showNotification` of type `error`.

| Condition | Message |
| --- | --- |
| HTTP 401 | Authentication failed. Reconnect to the environment in PPTB. |
| HTTP 403 on read | You don't have permission to read this data. |
| HTTP 403 on write | You don't have permission to change content snippets on this site. |
| HTTP 404 on update | This snippet no longer exists. It may have been deleted. The list is reloaded. |
| HTTP 429 | Too many requests. Wait a moment and try again. |
| HTTP 5xx or network error | The environment didn't respond. Try again later. |
| Conflict (FR-54) | This snippet was changed by someone else. Reload to see the latest version. |
| `languagelocale` query fails but the LCIDs loaded | The list is shown with LCIDs only, plus a warning: "Language names couldn't be loaded." |
| `organization` query fails but the LCIDs loaded | The list is shown without the **Base** badge, plus a warning. |

A failed save keeps the user's input in the form so that nothing they typed is lost.

## 9. Non-functional requirements

| Area | Requirement |
| --- | --- |
| Policy | Every write is previewed and confirmed, naming the target and scope (section 7). Nothing destructive runs on load. |
| APIs | Only documented `toolboxAPI` and `dataverseAPI` calls. No external domains, so no `cspExceptions`. |
| Build | Repo conventions: React, TypeScript, Fluent UI v9, Vite with the single IIFE bundle and the `fixHtmlForPPTB` plugin. |
| Performance | The language list appears within about two seconds. A site with 1,000 snippet records loads and groups within about five seconds; the grid stays responsive (virtualized rows). |
| HTML preview | Previews render in a sandboxed iframe (no scripts), so snippet HTML can't run code inside the tool. |
| Accessibility | Grid with column headers and keyboard navigation; status badges carry text, not only colour or icons; dialogs trap focus. |
| Themes | Tested live in PPTB in light and dark themes, including error, conflict and no-connection states. |

## 10. Future phases

Candidates, to be designed separately:

1. Translation coverage for other localized content (web pages, site markers, web templates, basic and
   multistep forms).
2. Export snippets to a file (for example XLIFF or CSV) for external translation, and import them back with a
   preview of the changes.
3. Copy snippets between sites or environments (secondary connection).
4. Support for standard data model sites (`adx_contentsnippet`).

## 11. Acceptance criteria

### Phase 1 acceptance

- [ ] Opening the tool with a connection shows the enabled languages without any click.
- [ ] The base language is listed first with a **Base** badge, and the count matches the number of rows.
- [ ] The list matches the languages shown as enabled in the Power Platform admin center.
- [ ] Switching the PPTB connection reloads the list for the new environment.

### Phase 2 acceptance

- [ ] The Site dropdown lists the environment's enhanced data model sites.
- [ ] The snippet list shows every active snippet of the site; its record count matches a direct query of
      `mspp_contentsnippets` for that site.
- [ ] Missing translations are shown per site language, and **Missing only** filters to them.
- [ ] Creating a snippet adds a record with the chosen name, type, language and value on the selected site, after
      a confirmation that names them; a duplicate name and language is blocked.
- [ ] Updating a snippet changes only the edited columns, after a diff and confirmation; a concurrent change is
      detected and stops the update.
- [ ] Translating to a missing language creates a record with the source's name, display name and type, and the
      target language; translating to an existing version updates it.
- [ ] Created and updated text appears on the live site in the right language (after the site's cache refresh).
- [ ] All states display as described in [section 6](#6-user-interface).
- [ ] Verified live in PPTB in light and dark themes; results recorded in the tool's testing notes.

## 12. Open questions

1. Should the language list also show installed but disabled languages (`RetrieveDeprovisionedLanguages`),
   greyed out?
2. Should **Translate** offer machine translation (for example Azure AI Translator)? That needs an external
   domain in `cspExceptions`, a key from the user, and a review step before saving.
3. Which version is the default translation source when a snippet exists both without a language and in the
   base language?
4. Should a snippet without a language ("All languages") count as covering every language, so that its other
   languages don't show as **Missing**?
5. Should the tool offer to clear the site cache after changes, or only explain that changes appear after the
   cache refreshes?
6. Should deactivating snippets be added (not deleting)?

## References

- [Customize labels to support multiple languages: manage languages for your organization](https://learn.microsoft.com/power-apps/developer/data-platform/customize-labels-support-multiple-languages#manage-languages-for-your-organization)
- [RetrieveProvisionedLanguages function](https://learn.microsoft.com/power-apps/developer/data-platform/webapi/reference/retrieveprovisionedlanguages)
- [Language (LanguageLocale) table reference](https://learn.microsoft.com/power-apps/developer/data-platform/reference/entities/languagelocale)
- [Content Snippet (mspp_contentsnippet) table reference](https://learn.microsoft.com/power-apps/developer/data-platform/reference/entities/mspp_contentsnippet)
- [Website Language (mspp_websitelanguage) table reference](https://learn.microsoft.com/power-apps/developer/data-platform/reference/entities/mspp_websitelanguage)
- [Power Pages enhanced data model](https://learn.microsoft.com/power-pages/admin/enhanced-data-model)
- [Enable languages (Power Platform admin center)](https://learn.microsoft.com/power-platform/admin/enable-languages)
