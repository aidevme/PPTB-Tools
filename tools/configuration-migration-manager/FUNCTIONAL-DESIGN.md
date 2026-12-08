# Configuration Migration Manager: functional design

**Status:** draft for review · **Tool folder:** `tools/configuration-migration-manager/` · **Date:** 2026-12-08

Configuration Migration Manager is a Power Platform ToolBox (PPTB) tool that moves configuration data between Dataverse
environments. It covers what Microsoft's
[Configuration Migration tool](https://learn.microsoft.com/power-platform/admin/manage-configuration-data) (CMT,
`DataMigrationUtility.exe`) does — create a schema, export data with it, import that data into another environment —
inside PPTB, with a modern Fluent UI v9 interface. Its schema and data files are compatible with CMT's, so a package
made by either tool can be used by the other and by Package Deployer.

> **Key takeaway:** the tool opens on a start page with three large choices (**Create schema**, **Export data**,
> **Import data**). Each choice is a guided, step-by-step flow. Nothing is written to Dataverse until the user reviews
> and confirms an import plan that names the target environment and every table it changes.

## 1. Goals and scope

### Goals

- Same functionality as CMT for the three tasks it offers, so CMT users can switch without retraining.
- File compatibility with CMT: the schema file (`data_schema.xml`) and the data package (a `.zip` with `data.xml`,
  `data_schema.xml` and `[Content_Types].xml`) are read and written in CMT's format.
- Run inside PPTB on its connections: no separate sign-in. CMT asks the user to sign in again for every task; this tool
  uses the PPTB connection (and an optional second connection for the target environment).
- A preview and confirmation before every import, as the PPTB
  [marketplace policy](https://docs.powerplatformtoolbox.com/policies/marketplace) requires.
- A start page and flows that feel modern: clear choices, visible progress, readable results, light and dark themes.

### In scope

| Area | Functionality |
| --- | --- |
| Create schema | Pick a solution, tables, columns and many-to-many relationships; validate dependencies; set uniqueness (compare) columns and plug-in options per table; optional per-table FetchXML filter; save the schema; load and modify an existing schema |
| Export data | Export the data a schema describes from the connected environment into a CMT-compatible `.zip` |
| Import data | Import a `.zip` into the target environment in multiple passes (dependencies first), matching existing records by GUID or compare columns, with user mapping and plug-in bypass |
| Logs | A run log per task, an import detail log, and a history of recent runs |

### Out of scope (first release)

- Package Deployer packages (the exported `.zip` can still be used in one).
- Tables and columns CMT doesn't support: the **Calendar** table and **Image** columns (see
  [Limitations](https://learn.microsoft.com/power-platform/admin/manage-configuration-data#limitations)). File columns
  are also excluded until their behavior is designed.
- Migrating solutions or metadata (tables, columns, forms). The target must already have the schema.
- Large-volume transactional data. Like CMT, the tool targets configuration and reference data.

## 2. Users

| Persona | Needs |
| --- | --- |
| Power Platform developer | Builds a schema once, exports reference data from development, imports it into test and production as part of a release |
| Functional consultant | Moves configuration records (settings tables, option-like reference tables, templates) between environments without code |
| Release manager | Reviews exactly what an import changes before it runs, and keeps the logs |

## 3. Start page

The start page is the first thing the user sees. It replaces CMT's radio-button list with three large, selectable
cards and shows the context the user needs to choose: which environment is connected, and what they did last.

### Layout

```text
┌──────────────────────────────────────────────────────────────────────────────────────┐
│  ⇄  Configuration Migration Manager                    ● contoso-dev   ⚙  ?           │
├──────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                      │
│   What would you like to do?                                                         │
│   Move configuration data between Dataverse environments.                            │
│                                                                                      │
│   ┌──────────────────────┐  ┌──────────────────────┐  ┌──────────────────────┐       │
│   │  ▤                   │  │  ⤴                   │  │  ⤵                   │       │
│   │  Create schema       │  │  Export data         │  │  Import data         │       │
│   │                      │  │                      │  │                      │       │
│   │  Describe the tables │  │  Export the data a   │  │  Import a data file  │       │
│   │  and columns to      │  │  schema describes    │  │  into an environment.│       │
│   │  export.             │  │  into a .zip file.   │  │  Review before it    │       │
│   │                      │  │                      │  │  runs.               │       │
│   │  Start →             │  │  Start →             │  │  Start →             │       │
│   └──────────────────────┘  └──────────────────────┘  └──────────────────────┘       │
│                                                                                      │
│   1 Schema  →  2 Export  →  3 Import          (how the three tasks fit together)     │
│                                                                                      │
│   Recent                                                                             │
│   ▤  accounts-config.xml        Schema · 12 tables     contoso-dev     2 hours ago   │
│   ⤴  release-42-data.zip        Export · 1,284 records contoso-dev     yesterday     │
│   ⤵  release-42-data.zip        Import · completed     contoso-test    yesterday     │
│                                                                                      │
└──────────────────────────────────────────────────────────────────────────────────────┘
```

### Behavior

- **Task cards.** Three Fluent UI `Card` components in a responsive grid: three columns on wide screens, one column below
  about 720 px. Each card has a large icon on a tinted circle, the task name, a two-line description and a **Start**
  action. The whole card is selectable (click, Enter or Space) and opens the task's flow directly; there's no separate
  **Continue** button as in CMT.
- **Visual style.**
  - A subtle brand gradient behind the page header.
  - Each card has its own accent from the Fluent palette tokens: brand for Create schema, teal for Export data,
    dark orange for Import data.
  - Cards lift on hover (shadow from `shadow4` to `shadow16`) and their icon circle fills with the accent color.
  - All colors come from Fluent tokens, so light and dark themes follow PPTB's theme. Motion is disabled when the user
    prefers reduced motion.
- **How it fits together.** A small three-step strip (Schema → Export → Import) explains the order of the tasks for
  first-time users. It can be dismissed and stays dismissed (tool setting).
- **Connection context.** The header shows the connected environment as a badge (green when connected). When PPTB has
  a secondary connection, the header shows both: **Source** (primary) and **Target** (secondary).
- **Recent.** The last ten runs (schemas saved, exports and imports) with file name, summary, environment and time. Selecting
  an entry reopens the flow with that file preselected; the files themselves aren't stored by the tool, only their
  paths and the summary (tool settings).
- **No connection.** The cards stay visible, but **Export data** and **Import data** show "Connect to an environment in
  PPTB first." **Create schema** also needs a connection (it reads metadata), so all three are disabled with that
  message.

## 4. Create schema

A wizard with a step indicator at the top (Fluent `TabList` styled as steps) and **Back** / **Next** at the bottom. Every
step can be revisited; the schema is kept in memory until saved.

| Step | What the user does |
| --- | --- |
| 1. Start | Choose **New schema** or **Load schema** (open an existing `data_schema.xml` to modify it, as in CMT's **File > Load Schema**) |
| 2. Tables | Choose a solution (or **Default Solution**) and add tables. A searchable table list on the left shows display name, logical name and an icon; **Add**, **Add all** and remove act on a **Selected** list on the right |
| 3. Columns | For each selected table, choose its columns. All valid columns are selected by default; unsupported columns (Image, File, calculated, rollup and other read-only columns) are listed but disabled with the reason |
| 4. Relationships | Shows the table's relationships. Many-to-many relationships between selected tables can be included. For lookups to tables that aren't selected, offers **Add related table** (CMT's **Show the relationships of the selected entity**) |
| 5. Import settings | Per table: the **compare columns** used to match records in the target (uniqueness condition), and whether to bypass plug-ins for that table. A global **Bypass plug-ins on all tables** switch (CMT's **Disable plug-ins on all entities for import**). Optional per-table **FetchXML filter** to export only some records |
| 6. Validate and save | Runs validation and shows the result. Then **Save schema**, or **Save and export** to continue straight into Export data with this schema |

### Validation

Validation follows CMT's **Tools > Validate Schema** and adds checks the UI can make in advance:

- **Missing dependencies:** lookup columns whose target table isn't in the schema. Each result offers **Add table** or
  **Remove column**.
- **Missing compare columns:** when a table has none, the result explains that the primary name column is used, as CMT
  does, and that this can update unrelated records with the same name.
- **Unsupported content:** Calendar tables and Image columns are removed with a message.
- **Invalid filters:** FetchXML that doesn't parse, or doesn't target the table it belongs to.

Errors block saving. Warnings (missing compare columns, for example) allow saving after an acknowledgment.

### Output

`data_schema.xml` in CMT's format, saved through PPTB's save dialog. When the schema is loaded again, columns and tables
that no longer exist in the environment are shown as warnings, not silently dropped.

## 5. Export data

| Step | What the user does |
| --- | --- |
| 1. Schema | Use the schema from Create schema, or open a `data_schema.xml` file (picker or drag and drop) |
| 2. Review | A summary: source environment, tables, column counts, filters, and the estimated record count per table (from a count query). Tables whose columns no longer exist are flagged |
| 3. Export | Choose the `.zip` file name in PPTB's save dialog, then export. A progress view shows each table with its record count and status (waiting, exporting, done, failed) and an overall progress bar |
| 4. Result | Records exported per table, the file path, warnings (for example columns skipped because they no longer exist), and **Open import with this file** |

Export reads the source environment only. It writes only the file the user picked.

## 6. Import data

Import is the only task that changes Dataverse, so it has a mandatory preview and confirmation.

| Step | What the user does |
| --- | --- |
| 1. Data file | Pick or drop a CMT-compatible `.zip`. The tool reads `data_schema.xml` and `data.xml` from it and shows the tables and record counts |
| 2. Target | Choose the target environment: the primary connection, or the secondary connection when the tool runs with two. The target is shown prominently in every following step |
| 3. Users | Only when the data contains user references (owner, lookups to `systemuser`). Map every source user to the user running the import, or use a **user map file**: load an existing one, or generate one to fill in (as in CMT). A table of source users with a target user picker allows mapping in the UI as well |
| 4. Analyze | The tool checks the target, read-only: missing tables or columns, and for each record whether it would be **created**, **updated** (matched by GUID or compare columns) or **skipped**. Lookups to records that aren't in the file or the target are reported |
| 5. Review and confirm | A preview: per table, the number of records to create and update, expandable to the records themselves (name, matching column values, changed columns). Plug-in bypass settings and the user mapping are summarized. **Import** asks for a final confirmation that names the target environment and the totals |
| 6. Import | Runs the import in passes; a live view per table shows created, updated and failed counts. The user can **Stop** between batches; records already written stay written, and the summary says so |
| 7. Result | Totals, failed records with the Dataverse error, **Download log**, and **Retry failed records** |

### How the import works

- **Multiple passes,** as in CMT: the first pass creates or updates records without the lookups that point to records
  not imported yet; later passes set those lookups once every record exists. Many-to-many relationships are associated
  in the last pass.
- **Matching:** a record is matched by its GUID first. If no record has that GUID and the table has compare columns,
  it's matched on those columns. With neither, it's matched on the primary name column (CMT's default). A matched record
  is updated with only the columns in the file; an unmatched one is created with the GUID from the file.
- **State:** `statecode` and `statuscode` are set after the record is written, because some states can't be set on
  create.
- **Batching:** writes use `executeBatch` (or `createMultiple` / `updateMultiple` where the table supports them) to keep
  the number of requests low.
- **Plug-ins:** CMT switches plug-in steps off for the import and back on afterwards, which changes the target
  environment and leaves steps off if the import is interrupted. This tool sends Dataverse's
  [bypass custom business logic](https://learn.microsoft.com/power-apps/developer/data-platform/bypass-custom-business-logic)
  header on each write instead, which needs the corresponding privilege. When the user doesn't have it, the analysis
  step says so and offers to import without bypassing. Switching steps off is not offered.

## 7. Logs and history

- **Run log:** every step of the current task (connections, queries, batches, errors) with timestamps, viewable in a
  **Logs** panel and downloadable as text. Equivalent to CMT's `DataMigrationUtility.log`.
- **Import detail log:** one line per record of the last import (table, record, action, result). Equivalent to CMT's
  `ImportDataDetail.log`.
- **History:** the Recent list on the start page (section 3). Logs aren't kept between sessions unless downloaded.

## 8. File formats

The tool reads and writes CMT's files:

| File | Content |
| --- | --- |
| `data_schema.xml` | Tables, columns (with type and whether they're compare columns), relationships, plug-in option per table, optional FetchXML filter per table |
| `data.xml` | The records per table: GUID, column values (lookups with their target table), and many-to-many associations |
| `[Content_Types].xml` | The package's content types, as CMT writes it |
| User map file (`.xml`) | Source users and the target users they map to |

The exact element and attribute names are taken from files CMT produces, kept as test fixtures in
`tools/configuration-migration-manager/test/reference/`, and the tool's output is compared with them in tests (the same
approach as the Early-Bound TypeScript Generator's `test/reference/`). Round trips are tested both ways: a CMT export
imported by this tool, and this tool's export imported by CMT.

## 9. What this tool changes

For the README's `## What this tool changes` section, as the marketplace policy requires:

| Change | Where | When |
| --- | --- | --- |
| Creates and updates records of the tables in the data file, sets their state, and associates many-to-many relationships | The target environment | **Import data**, after the preview and the confirmation that names the target and the totals |
| Writes a schema file (`.xml`) | The file picked in PPTB's save dialog | **Save schema** in Create schema |
| Writes a data package (`.zip`) | The file picked in PPTB's save dialog | **Export data** |
| Writes a user map file or a log file | The file picked in PPTB's save dialog | **Generate user map file**, **Download log** |
| Remembers recent runs (file paths and summaries) and dismissed tips | PPTB tool settings | After each run |

Nothing is written on load. The tool never deletes records and never changes plug-in registrations.

## 10. PPTB integration

- **Connections:** `features.connections: { "min": 1, "max": 2 }` in `package.json` (`pptb-validate` reports the
  older `features.multiConnection` as deprecated). With one connection, export and import use
  it (the user switches the PPTB connection between export and import, as with CMT's second sign-in). With two, the
  primary is the source and the secondary the target, and **Import data** can import straight after an export.
- **Dataverse:** `dataverseAPI.getAllEntitiesMetadata`, `getEntityMetadata`, `getSolutions`, `queryData`,
  `fetchXmlQuery`, `create`, `update`, `executeBatch`, `createMultiple`, `updateMultiple`, `associate`, all with the
  `connectionTarget` argument for the target. Calls are checked against the PPTB API reference while building; no
  undocumented API is used.
- **Files:** `toolboxAPI.fileSystem.selectPath` and `readBinary` to open files, `saveFile` to write them; drag and drop
  reads dropped files in the browser. `.zip` packages are read and written with `fflate`, as in the Power Pages
  Localization Manager.
- **CSP:** no external domains. `cspExceptions` stays empty.

## 11. Non-functional requirements

| Area | Requirement |
| --- | --- |
| Performance | Export streams records per table with paging; import writes in batches (for example 100 requests). A 10,000-record package imports without freezing the UI; progress updates at least every batch |
| Reliability | Every batch result is checked; one failed record doesn't stop the import. **Stop** finishes the current batch, then stops |
| Accessibility | Keyboard access to every card, step and table; visible focus; screen reader labels for icons and progress; WCAG 2.2 AA contrast in both themes |
| Themes | Light and dark through Fluent tokens only; tested in both before release |
| Errors | Dataverse errors shown in plain language with the record and table, and the raw message in the log |
| Build | React + TypeScript + Fluent UI v9 + Vite, single IIFE bundle, following the repository's PPTB build constraints |

## 12. Proposed structure

Following the repository's conventions for tools:

```text
src/
├── core/        # pure TS: schema model, CMT XML read/write, import planning (passes, matching), validation
├── services/    # PPTB adapters: metadata, record reads and batched writes, files
├── hooks/       # useSchemaBuilder, useExport, useImportPlan, useImportRun, useRecentRuns
├── components/
│   ├── apps/    # App (start page and routing), CreateSchemaApp, ExportDataApp, ImportDataApp
│   ├── start/   # TaskCard, RecentRuns, HowItWorks
│   └── shared/  # StepIndicator, FileDropZone, ProgressTable, LogPanel, dialogs
├── styles/      # one makeStyles hook file per component
└── types/
test/            # vitest: XML round trips against CMT reference files, import planning
```

## 13. Delivery phases

| Phase | Content |
| --- | --- |
| 1. Foundations | Start page, CMT schema and data file read/write with reference tests, Create schema (without filters), Export data |
| 2. Import | Import data with analysis, preview, confirmation, passes, matching, plug-in bypass, logs |
| 3. Parity and polish | User mapping, FetchXML filters, Load schema warnings, Retry failed records, Recent runs, two-connection flow |

## 14. Open questions

- Should **Import data** also offer CMT's option to move DateTime values forward for demo environments?
- Should a schema remember the solution it was built from, so loading it filters the table list again?
- Should the tool offer a direct **Migrate** task (export from the primary connection and import into the secondary in
  one flow, without a file), or keep CMT's three tasks only?
- Which batch size and degree of parallelism stay within Dataverse service protection limits for typical
  environments?

## Related links

- [Move configuration data across environments and organizations with the Configuration Migration tool](https://learn.microsoft.com/power-platform/admin/manage-configuration-data)
- [Create a schema to export configuration data](https://learn.microsoft.com/power-platform/admin/create-schema-export-configuration-data)
- [Modify a configuration data schema](https://learn.microsoft.com/power-platform/admin/modify-configuration-data-schema)
- [Import configuration data](https://learn.microsoft.com/power-platform/admin/import-configuration-data)
- [Bypass custom business logic](https://learn.microsoft.com/power-apps/developer/data-platform/bypass-custom-business-logic)
- [PPTB marketplace policy](https://docs.powerplatformtoolbox.com/policies/marketplace)
- [PPTB AI-assisted development policy](https://docs.powerplatformtoolbox.com/policies/ai-assisted-development)
