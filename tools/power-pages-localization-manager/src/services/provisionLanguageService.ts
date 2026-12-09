import { isGuid } from '../core/odata';

/** The result of {@link provisionLanguage}. */
export interface ProvisionLanguageResult {
    /**
     * The id of the background job (`asyncoperation`) that provisions the language, lowercase; `null` when the
     * response didn't include a valid id.
     */
    asyncOperationId: string | null;
}

/**
 * Enables (provisions) a language in the connected environment by starting a background job with the Dataverse
 * `ProvisionLanguageAsync` action. The call returns as soon as the job is queued; provisioning itself can take many
 * minutes, and the language is enabled once the job has succeeded.
 *
 * @remarks
 * This changes the environment, not just the tool's data: only call it after the user has confirmed it, naming the
 * environment and the language. The caller needs the privileges of the `ProvisionLanguageAsync` message (in practice
 * a System Administrator), and the language pack for the language must be installed.
 *
 * @param lcid - The language to provision, as a locale id (LCID), for example `1036` for French (France).
 * @returns The id of the background job.
 * @throws When `lcid` isn't a positive integer, or when Dataverse rejects the request.
 */
export async function provisionLanguage(lcid: number): Promise<ProvisionLanguageResult> {
    if (!Number.isInteger(lcid) || lcid <= 0) throw new Error(`Invalid language id (LCID): ${lcid}`);
    const response = (await window.dataverseAPI.execute({
        operationName: 'ProvisionLanguageAsync',
        operationType: 'action',
        parameters: { Language: lcid },
    })) as { AsyncOperationId?: unknown } | null | undefined;
    const id = typeof response?.AsyncOperationId === 'string' ? response.AsyncOperationId.toLowerCase() : null;
    return { asyncOperationId: id && isGuid(id) ? id : null };
}
