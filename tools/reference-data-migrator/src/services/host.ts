/**
 * Checks whether the tool runs inside PPTB: `window.toolboxAPI` exists only there, not in a regular browser tab
 * (`npm run dev`).
 *
 * @returns True inside PPTB.
 */
export function isHostAvailable(): boolean {
    return typeof window !== 'undefined' && window.toolboxAPI !== undefined;
}

/**
 * Reads the tool's connections: the primary one and, when PPTB opened the tool with two, the secondary one.
 *
 * @returns The primary and secondary connections (`null` where a slot is empty).
 */
export async function loadConnections(): Promise<{ primary: ToolBoxAPI.Connection | null; secondary: ToolBoxAPI.Connection | null }> {
    const [primary, secondary] = await Promise.all([
        window.toolboxAPI.connections.getConnection('primary'),
        window.toolboxAPI.connections.getConnection('secondary').catch(() => null),
    ]);
    return { primary, secondary };
}
