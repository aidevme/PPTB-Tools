/**
 * Opens and saves schema files through PPTB's file dialogs. Saving writes only the file the user picks in the save
 * dialog.
 */
import { parseSchema, serializeSchema } from '../core';
import type { MigrationSchema } from '../types';

const SCHEMA_FILTERS: ToolBoxAPI.FileDialogFilter[] = [{ name: 'Schema file', extensions: ['xml'] }];

/** A schema read from a file. */
export interface OpenedSchema {
    path: string;
    schema: MigrationSchema;
}

/**
 * Asks for a schema file and reads it.
 *
 * @returns The schema and its path, or `null` when the user cancelled.
 * @throws `SchemaParseError` when the file isn't a schema file.
 */
export async function openSchemaFile(): Promise<OpenedSchema | null> {
    const path = await window.toolboxAPI.fileSystem.selectPath({
        type: 'file',
        title: 'Load schema',
        buttonLabel: 'Load',
        filters: SCHEMA_FILTERS,
    });
    if (!path) return null;
    const xml = await window.toolboxAPI.fileSystem.readText(path);
    return { path, schema: parseSchema(xml) };
}

/**
 * Asks where to save a schema and writes it as `data_schema.xml` content.
 *
 * @param schema - The schema.
 * @param defaultName - The file name the save dialog suggests.
 * @returns The saved path, or `null` when the user cancelled.
 */
export async function saveSchemaFile(schema: MigrationSchema, defaultName = 'data_schema.xml'): Promise<string | null> {
    return window.toolboxAPI.fileSystem.saveFile(defaultName, serializeSchema(schema), SCHEMA_FILTERS);
}
