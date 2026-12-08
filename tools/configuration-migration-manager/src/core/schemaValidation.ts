/**
 * Checks a schema before it is saved, like the CMT's **Validate Schema**. Pure functions: no PPTB, no I/O.
 */
import type { MigrationSchema, SchemaIssue } from '../types';
import { lookupTargetsOf } from './schema';

/**
 * Tables every environment has, whose records are matched rather than migrated. A lookup to one of them isn't a
 * missing dependency.
 */
export const SYSTEM_TABLES: ReadonlySet<string> = new Set(['systemuser', 'team', 'businessunit', 'organization', 'transactioncurrency']);

/**
 * Checks a FetchXML filter well enough to catch typing mistakes: it must be a `<fetch>` element with an `<entity>`
 * for the table, and its tags must be balanced.
 *
 * @param filter - The FetchXML.
 * @param table - The logical name of the table it filters.
 * @returns The problem, or `null` when the filter looks valid.
 */
export function checkFetchXml(filter: string, table: string): string | null {
    const source = filter.trim();
    if (!/^<fetch\b/i.test(source)) return 'The filter must start with a <fetch> element.';
    const entity = /<entity\b[^>]*\bname\s*=\s*["']([^"']+)["']/i.exec(source)?.[1];
    if (!entity) return 'The filter has no <entity name="…"> element.';
    if (entity.toLowerCase() !== table.toLowerCase()) return `The filter's entity is ${entity}, not ${table}.`;
    const stack: string[] = [];
    for (const match of source.matchAll(/<(\/?)([A-Za-z][\w-]*)\b[^>]*?(\/?)>/g)) {
        const [, closing, name, selfClosing] = match;
        if (selfClosing) continue;
        if (!closing) stack.push(name.toLowerCase());
        else if (stack.pop() !== name.toLowerCase()) return `The filter's </${name}> doesn't match an open element.`;
    }
    if (stack.length > 0) return `The filter's <${stack[stack.length - 1]}> isn't closed.`;
    return null;
}

/**
 * Validates a schema.
 *
 * - **Error:** no tables; a table without columns; an invalid FetchXML filter.
 * - **Warning:** a lookup to a table that isn't in the schema (records would import with the lookup empty unless the
 *   target already has them); a table without compare columns (records are matched by their ID only).
 *
 * @param schema - The schema.
 * @returns The issues, errors first.
 */
export function validateSchema(schema: MigrationSchema): SchemaIssue[] {
    const issues: SchemaIssue[] = [];
    if (schema.entities.length === 0) {
        issues.push({ severity: 'error', table: null, message: 'Add at least one table.' });
        return issues;
    }
    const inSchema = new Set(schema.entities.map((e) => e.name));
    for (const entity of schema.entities) {
        if (!entity.fields.some((f) => !f.primaryKey)) {
            issues.push({ severity: 'error', table: entity.name, message: `${entity.displayName} has no columns to export.` });
        }
        if (entity.filter?.trim()) {
            const problem = checkFetchXml(entity.filter, entity.name);
            if (problem) issues.push({ severity: 'error', table: entity.name, message: `${entity.displayName}: ${problem}` });
        }
        for (const field of entity.fields) {
            if (!field.lookupType || field.type === 'owner') continue;
            const missing = field.lookupType.split('|').filter((t) => t && t !== entity.name && !inSchema.has(t) && !SYSTEM_TABLES.has(t));
            if (missing.length === 0) continue;
            issues.push({
                severity: 'warning',
                table: entity.name,
                message: `${entity.displayName}.${field.displayName} looks up ${missing.join(', ')}, which ${missing.length === 1 ? 'isn’t' : 'aren’t'} in the schema.`,
                addTables: missing,
                removeField: field.name,
            });
        }
        if (!entity.fields.some((f) => f.updateCompare)) {
            issues.push({
                severity: 'warning',
                table: entity.name,
                message: `${entity.displayName} has no compare columns: records are matched by their ID only.`,
            });
        }
    }
    return issues.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'error' ? -1 : 1));
}

/**
 * The tables a schema's lookups need that aren't in it (system tables left out).
 *
 * @param schema - The schema.
 * @returns The logical names of the missing tables.
 */
export function missingDependencies(schema: MigrationSchema): string[] {
    const inSchema = new Set(schema.entities.map((e) => e.name));
    const missing = new Set<string>();
    for (const entity of schema.entities) for (const t of lookupTargetsOf(entity)) if (!inSchema.has(t) && !SYSTEM_TABLES.has(t)) missing.add(t);
    return [...missing].sort();
}
