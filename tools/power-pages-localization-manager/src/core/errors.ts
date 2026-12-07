/** Whether a failed call was reading or writing, which changes the 403 message. */
export type Operation = 'read' | 'write';

/**
 * Extracts an HTTP status code from an error thrown by `dataverseAPI`.
 *
 * @remarks
 * The PPTB API doesn't document the error shape, so this checks `status` / `statusCode` properties first and then
 * looks for a status code in the message text.
 *
 * @param error - The caught value.
 * @returns The status code, or `null` when none was found.
 */
export function getErrorStatus(error: unknown): number | null {
    if (error && typeof error === 'object') {
        const candidate = error as { status?: unknown; statusCode?: unknown };
        for (const value of [candidate.status, candidate.statusCode]) {
            if (typeof value === 'number' && value >= 400) return value;
            if (typeof value === 'string' && /^\d{3}$/.test(value)) return Number(value);
        }
    }
    const match = /\b(401|403|404|409|412|429|5\d\d)\b/.exec(errorText(error));
    return match ? Number(match[1]) : null;
}

/**
 * Turns an error into a plain-language message for the user (the technical detail belongs in the console).
 *
 * @param error - The caught value.
 * @param operation - Whether the call read or wrote data.
 * @returns A short message without stack traces.
 */
export function toFriendlyMessage(error: unknown, operation: Operation = 'read'): string {
    if (error instanceof ConflictError) return error.message;
    const status = getErrorStatus(error);
    switch (status) {
        case 401:
            return 'Authentication failed. Reconnect to the environment in PPTB.';
        case 403:
            return operation === 'write'
                ? "You don't have permission to change content snippets on this site."
                : "You don't have permission to read this data.";
        case 404:
            return operation === 'write'
                ? 'This snippet no longer exists. It may have been deleted.'
                : 'The requested data was not found.';
        case 412:
            return CONFLICT_MESSAGE;
        case 429:
            return 'Too many requests. Wait a moment and try again.';
        default:
            if (status !== null && status >= 500) return "The environment didn't respond. Try again later.";
    }
    const text = errorText(error);
    if (/network|failed to fetch|timeout/i.test(text)) return "The environment didn't respond. Try again later.";
    return text ? `Something went wrong: ${firstLine(text)}` : 'Something went wrong.';
}

/** Message shown when a record changed between loading it and saving it. */
export const CONFLICT_MESSAGE = 'This snippet was changed by someone else. Reload to see the latest version.';

/** Thrown when a record changed after it was loaded (optimistic concurrency check). */
export class ConflictError extends Error {
    constructor() {
        super(CONFLICT_MESSAGE);
        this.name = 'ConflictError';
    }
}

function errorText(error: unknown): string {
    if (error instanceof Error) return error.message;
    if (typeof error === 'string') return error;
    if (error && typeof error === 'object' && 'message' in error) return String((error as { message: unknown }).message);
    return '';
}

function firstLine(text: string): string {
    const line = text.split(/\r?\n/)[0].trim();
    return line.length > 200 ? `${line.slice(0, 200)}…` : line;
}
