# Reference Data Migrator

A [Power Platform ToolBox](https://www.powerplatformtoolbox.com/) (PPTB) tool that moves configuration data between
Dataverse environments: create a schema, export the data it describes, and import it into another environment after a
preview. It offers what Microsoft's
[Configuration Migration tool](https://learn.microsoft.com/power-platform/admin/manage-configuration-data) does,
inside PPTB, and is meant to read and write that tool's schema and data files.

> **Status: in development.** The start page, **Create schema**, **Export data** and **Import data** are built; Import
> data hasn't been tested against a live environment yet. The full design is in [FUNCTIONAL-DESIGN.md](FUNCTIONAL-DESIGN.md).

## Screenshots

The start page in the light theme, connected to a source and a target environment:

![The Reference Data Migrator start page in the light theme: the header shows the Source and Target environment badges, and three cards offer Create schema, Export data and Import data as steps 1 to 3](https://raw.githubusercontent.com/aidevme/PPTB-Tools/main/assets/reference-data-migrator/start-page.png)

The same page in the dark theme:

![The Reference Data Migrator start page in the dark theme, with the same header badges and the three task cards](https://raw.githubusercontent.com/aidevme/PPTB-Tools/main/assets/reference-data-migrator/start-page-dark.png)

## Features

- **Start page:** "What would you like to do?" with one large card per task (**Create schema**, **Export data**,
  **Import data**), each with its step number, icon and description. Selecting a card opens the task. The cards slide
  up one after another, 100 ms apart (Fluent's `Stagger` and `Slide` motion). The
  cards lift on hover and use their own accent color; animations are off when the system asks for reduced motion.
  Without a connection the cards are disabled and say why.
- **How it works:** a strip under the cards explains the order (1 Schema → 2 Export → 3 Import). It can be dismissed,
  and stays dismissed.
- **Connections:** the header shows the connected environment as a badge under the tool's name (its URL in a
  tooltip), or **Not connected**. When PPTB opens the tool with two connections, it shows the primary one as
  **Source** and the secondary one as **Target** (the environment Import data writes to). The badges follow PPTB's
  connection changes; **Refresh** (the icon button in the header's top-right corner) reads the connections again.
- **Settings:** the Settings button next to **Refresh** opens a panel on the right, with the settings in tabs
  (**Scheme**, **Export** and **Import**; Export has no settings yet).
  **Scheme** has **Show only solution(s) that contain table(s)** (off by default, with an info button that explains
  it), which sets whether the Tables step in Create schema starts with its solution list filtered. **Import** has
  **How should users be mapped?** (**Map every user to me** by default, or **Keep the users from the file**), the
  choice the Users step in Import data starts with; the step can still change it for one import. **Save** stores the
  changes (it's enabled only when a value changed) and says so in the panel if saving fails; closing the panel
  discards unsaved changes.
- **Task pages:** each task opens in place of the start page, with **Back**, the task's commands, the task title and
  the environment it uses.
- **Create schema:** a wizard over the source environment (the primary connection), with a step indicator:
  1. **Start:** a new schema, or **Load schema** to open a `data_schema.xml` file.
  2. **Tables:** choose where the tables come from, **By Solution** (recommended, the default) or **By Publisher**
     (tables whose name starts with the publisher's customization prefix, such as `contoso_`), and select one or more
     solutions or publishers; tables are listed only once at least one is selected. Both dropdowns can be typed into:
     from three characters on, they list only the options whose name starts with the typed text. Every solution is offered
     by name; **Show only solutions that contain tables** hides the ones without tables (counted from the solution
     components). It starts as set in Settings (off by default); changing it on the step lasts for that visit only. A search narrows the list (it's
     disabled until a solution or publisher is selected);
     **Add** adds the checked tables with every column that can be migrated, **Add all shown** every table listed.
     Added rows fly across to **In the schema**; a removed table flies back to the list, or fades away when the
     filters hide it (the first 12 rows of a large add; nothing with reduced motion).
  3. **Columns:** per table, the columns to export. The primary key is always exported; image, file, read-only and
     helper columns (such as a lookup's name) can't be migrated and are shown disabled with the reason.
  4. **Relationships:** per table, the many-to-many relationships to export; a relationship to a table that isn't in
     the schema is marked.
  5. **Import settings:** bypass plug-ins on all tables or per table, each table's compare columns (matching records in
     the target; without them records are matched by ID), and an optional FetchXML filter, checked as you type, in a
     small FetchXML editor: syntax highlighting, line numbers, and **Format** (Shift+Alt+F), which pretty-prints the
     XML; a saved filter is shown formatted.
  6. **Validate & save:** a summary, the issues found (missing lookup tables, tables without compare columns, invalid
     filters) with **Add** / **Remove the column** fixes, **Save schema**, and **Export data**, which opens Export
     data with this schema. Errors must be fixed before saving or exporting.

  **New**, **Load schema** and **Back** ask before discarding unsaved changes. The schema file follows the CMT's
  format as far as it is publicly documented; it hasn't been checked against files the CMT wrote yet.
- **Export data:** a wizard over the source environment (the primary connection):
  1. **Schema:** **Open schema** to open a `data_schema.xml` file, or arrive from Create schema with its schema.
  2. **Review:** the source environment and, per table, the columns, relationships, filter and estimated record count
     (an aggregate count; tables over 50,000 records show "50,000+"). Tables that no longer exist, and columns that no
     longer exist or can't be migrated, are flagged and skipped.
  3. **Export:** the records are read table by table (5,000 per page, with the table's filter), then the many-to-many
     associations. Each table shows waiting, exporting (with the records read so far), done, failed or stopped, under
     an overall progress bar. **Stop** finishes the current page and keeps what was read.
  4. **Result:** records per table, warnings (skipped tables and columns, failed reads), and the save dialog for the
     data package (`data.xml`, `data_schema.xml`, `[Content_Types].xml` in a `.zip`). If the dialog is cancelled, or
     the export was stopped, **Save package** saves it later; **Import this package** opens Import data with it;
     **Export another schema** starts over.

  Party list columns and self-referencing many-to-many relationships aren't exported yet; they're skipped with a
  warning. The `data.xml` follows the CMT's format as far as it is publicly documented; it hasn't been checked against
  files the CMT wrote yet.
- **Import data:** the only task that writes to Dataverse, with a preview and a confirmation:
  1. **Data file:** **Open data package** to open a `.zip` with `data.xml` and `data_schema.xml`, or arrive from Export
     data with its package. The tables are listed with their record and association counts.
  2. **Target:** the environment to import into. With two connections the secondary (target) one is selected first and
     the primary can be chosen instead; the target is shown on every following step.
  3. **Users** (only when the data has owners or user lookups): map every user to the user running the import (the
     default, or the one set on the Settings panel's Import tab), or keep the users and teams the target has with the
     same ID and map the others to you.
  4. **Analyze & review:** reads the target only. Per table: whether it exists, which columns it lacks (skipped), and
     for each record whether it's created (with the GUID from the file) or updated, matched by GUID first and then by
     the compare columns (or the primary name column when there are none). Lookups to records that are neither in
     the file nor in the target are left empty and reported. The preview shows the totals, each table (expandable to
     its first 200 records) and the warnings. **Bypass custom business logic** sends Dataverse's
     `MSCRM.BypassBusinessLogicExecution` header for the tables the schema marks (it needs the
     `prvBypassCustomBusinessLogic` privilege); plug-in steps are never switched off. **Import** asks for a final
     confirmation that names the target environment and the totals.
  5. **Import:** in passes, four records at a time: create or update the records, then set the lookups to records in
     the file, then each record's state and status, then associate the many-to-many relationships (existing associations
     are left as they are). A live view shows created, updated and failed counts per table. **Stop** lets the records
     being written finish, then stops; what was written stays written.
  6. **Result:** the totals, every failed write with the Dataverse error, **Download log** (the import detail log, one
     line per write) and **Import another file**. Importing the same file again needs a new analysis.

  Records are written one request each (`create` / `update` / `associate`), not with `executeBatch`; party list
  columns aren't imported. Not built yet: user map files, a target user picker, **Retry failed records**, and the run
  log.
- **Footer:** the tool's icon, name and version, a reminder that nothing is written before you confirm an import, and
  links to this README and the source on GitHub (they open in a new window).

## What this tool changes

Create schema only reads Dataverse metadata (solutions, publishers, tables, columns, relationships); Export data only
reads metadata and the records of the schema's tables; Import data reads the target until you confirm the import. The
tool changes:

| Change | Where | When |
| --- | --- | --- |
| Creates and updates records of the tables in the data package, sets their state and status, and associates many-to-many relationships; never deletes records or changes plug-in registrations | The target environment you choose (shown on every step and named in the confirmation) | **Import** in Import data, after the preview and the confirmation that names the target and the totals |
| Writes the import detail log (`ImportDataDetail.log`), replacing it if it exists | The file you pick in PPTB's save dialog | **Download log** in Import data |
| Remembers that the "how it works" strip was dismissed | PPTB tool settings (`start.howItWorksDismissed`) | When you dismiss the strip |
| Saves the Settings panel's values (**Show only solution(s) that contain table(s)**, **How should users be mapped?**) as one value | PPTB tool settings (`toolConfig`) | **Save** in Settings |
| Writes a schema file (`data_schema.xml` format), replacing it if it exists | The file you pick in PPTB's save dialog | **Save schema** in Create schema |
| Writes a data package (`.zip` with `data.xml`, `data_schema.xml`, `[Content_Types].xml`), replacing it if it exists | The file you pick in PPTB's save dialog | When an export finishes, or **Save package** in Export data |

Nothing is written on load. The design's other planned changes (user map files, recent runs) are listed in
[FUNCTIONAL-DESIGN.md](FUNCTIONAL-DESIGN.md#9-what-this-tool-changes) and move here as each one is built.

## Development

```bash
npm install
npm run dev        # Vite dev server in a regular browser tab (the PPTB APIs are absent)
npm run build      # tsc typecheck + vite build -> dist/ (single IIFE bundle)
npm run watch      # rebuild dist/ on change
npm test           # vitest
npm run lint:tsdoc # TSDoc comment syntax
npm run validate   # pptb-validate, the PPTB manifest checks
```

To test inside PPTB, build, enable the Debug Menu in PPTB's Settings, use **Debug > Browse** to load this folder, and
connect to a Dataverse environment. Reopen the tool tab after each rebuild. The `vite.config.ts` keeps the build as a
single IIFE script, which PPTB needs to load the tool from a local folder.

### Structure

```text
src/
├── main.tsx      # theme; renders components/apps/App.tsx
├── config/       # the tool's settings (ToolConfig): bundled defaults (reference-data-migrator-config.json),
│                 # mergeToolConfig, toolConfigEquals; pure TS
├── core/         # pure TS: tasks, metadata → CMT type mapping, schema model, data_schema.xml, validation,
│                 # export FetchXML, data.xml and the data package (write and read), import planning
├── services/     # PPTB adapters: host and connections, metadata, schema files, record export, import (target
│                 # reads, writes, the analysis and the passes), tool settings, notifications
├── hooks/        # useConnections, useToolSettings, useSettingsDraft, useBooleanSetting, useSchemaBuilder, useSolutions, usePublishers,
│                 # useSolutionComponents (placeholder), useLoadable, useDataExport, useDataImport, useRowFlight,
│                 # useTheme
├── components/   # apps/ (App, TaskPage, CreateSchemaApp, ExportDataApp, ImportDataApp), schema/, export/ and
│                 # import/ (the wizards' steps), start/ (StartPage, TaskCard, HowItWorks), layout/ (header,
│                 # footer), shared/
├── styles/       # one makeStyles hook file per component
└── types/
test/             # vitest
```

Run `npm test` from PowerShell or cmd: started from Git Bash, vitest 5 fails before any test runs with "Cannot read
properties of undefined (reading 'config')".

## AI Assistance

A substantial part of this tool's code and documentation was written with Claude Code (Anthropic). The tool is
reviewed, tested and maintained by the contributors listed in `package.json`, who are responsible for every line of it,
including the paths that write to Dataverse.

## Credits

This tool closely follows the features and workflow of Microsoft's **Configuration Migration tool**
(`DataMigrationUtility.exe`, part of the `Microsoft.CrmSdk.XrmTooling.ConfigurationMigration.Wpf` package):

- **Original:** [Configuration Migration tool](https://learn.microsoft.com/power-platform/admin/manage-configuration-data),
  by Microsoft.
- **License:** proprietary Microsoft software, under the license terms on its
  [NuGet package](https://www.nuget.org/packages/Microsoft.CrmSdk.XrmTooling.ConfigurationMigration.Wpf) page.
- **Relationship:** written independently against PPTB's APIs. It uses none of the original's code, and
  reads and writes the schema and data file formats as Microsoft documents them publicly. It isn't affiliated with or
  endorsed by Microsoft.
