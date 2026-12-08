/**
 * Shows a PPTB notification; logs to the console when running outside PPTB.
 *
 * @param type - The notification type.
 * @param title - Short title.
 * @param body - Plain-language message (no stack traces).
 */
export function notify(type: 'info' | 'success' | 'warning' | 'error', title: string, body: string): void {
    if (!window.toolboxAPI?.utils) {
        console.info(`[${type}] ${title}: ${body}`);
        return;
    }
    window.toolboxAPI.utils
        .showNotification({ title, body, type, duration: type === 'error' ? 0 : 4000 })
        .catch((error: unknown) => console.error('Error showing a notification:', error));
}
