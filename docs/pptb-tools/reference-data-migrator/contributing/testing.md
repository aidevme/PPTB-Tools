# Testing

The tool is tested in two ways: automated unit tests for its pure logic and settings, and manual checks inside
Power Platform ToolBox (PPTB) against real environments.

## Unit tests

Run `npm test` from `tools/reference-data-migrator/` in PowerShell or cmd (from Git Bash, vitest 5 fails before
any test runs). The vitest suite in `test/` covers the tasks, the schema model and `data_schema.xml`, the export
and `data.xml`, the import planning, XML formatting, and the tool settings (defaults, merge, load and save against a
stubbed `toolboxAPI.settings`).

## Live testing in Power Platform ToolBox

Unit tests can't prove the tool works inside PPTB against a real environment, so this page records the manual
checks run in PPTB and the steps for the ones still to do. The PPTB marketplace's
[AI-assisted development policy](https://docs.powerplatformtoolbox.com/policies/ai-assisted-development) requires
them: a person runs the tool against a real Dataverse environment, in both light and dark themes, with realistic
data volumes, including the error paths.

Import data writes to the target environment. Use two **test environments** (a source and a throwaway target),
never a production environment.

### Results

| Check | Result | Date | PPTB | Tool | Notes |
| --- | --- | --- | --- | --- | --- |
| Load the built tool (Debug → Browse) and connect, with one and with two connections | **To do** | | | | Header shows the environment, or Source and Target |
| Create schema: tables by solution and by publisher, columns, relationships, import settings, Save schema | **To do** | | | | |
| Create schema: Load schema, and the discard prompts | **To do** | | | | |
| Export data: review, export with Stop, save the package | **To do** | | | | Include a table with more than 5,000 records |
| Import data: analyze and review against the target | **To do** | | | | Created, updated, missing columns and lookups |
| Import data: import, the confirmation, and the result | **To do** | | | | See [Import data](#import-data) |
| Import data: Stop while importing | **To do** | | | | |
| Settings panel: change, Save, reopen | **To do** | | | | The Tables step and the Users step start from the saved settings |
| Light theme | **To do** | | | | See [Themes](#themes) |
| Dark theme | **To do** | | | | See [Themes](#themes) |
| Switching theme while the tool is open | **To do** | | | | See [Themes](#themes) |
| Crash screen in both themes | **To do** | | | | See [Themes](#themes), step 4 |
| Error paths | **To do** | | | | See [Error paths](#error-paths) |

When a check passes, fill in the date, the PPTB Desktop version and the tool version (shown in the footer), and
change **To do** to **Pass**. A check that fails gets **Fail** and a link to the issue.

### Import data

1. Export a few tables from the source, including one with lookups to another exported table, one with an
   inactive record, and one many-to-many relationship.
2. Import the package into the target. Check that the confirmation names the target environment and the totals,
   and says the import can't be undone.
3. In the target, check the created and updated records, the lookups, the state and status, and the associations.
4. Import the same package again: every record is now **updated**, none created.
5. With the target connection changed after **Analyze** (switch the secondary connection in PPTB), check that the
   analysis is discarded and **Import** writes nothing.

### Themes

1. Set PPTB to the light theme, open the tool and go through the start page, each task's steps, the Settings panel
   and the dialogs. Everything stays legible, including badges, tables and the FetchXML editor.
2. Repeat in the dark theme.
3. With the tool open, switch PPTB's theme: the tool follows without reloading.
4. Crash screen: in a `npm run dev` build, throw an error from a component (for example at the top of
   `StartPage`), then load that build in PPTB in each theme. The "Something went wrong" page follows the theme:
   dark text on a light background in the light theme, light text on a dark background in the dark theme. Undo
   the change afterwards.

### Error paths

- **Missing permissions:** import with a user who can't create records in one of the tables: the failed writes are
  listed in the result with the Dataverse error, and the other tables are imported.
- **Bypass without the privilege:** import with **Bypass custom business logic** as a user without
  `prvBypassCustomBusinessLogic`: the error is reported.
- **Expired connection:** let the connection expire, then analyze or export: the error is shown, and nothing is
  written.
- **Empty results:** a table with no records, and a FetchXML filter that matches nothing, export and import
  without errors.
