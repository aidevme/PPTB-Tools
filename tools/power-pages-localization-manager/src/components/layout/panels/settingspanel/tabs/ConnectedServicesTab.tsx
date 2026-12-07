import { useState, type ReactElement } from 'react';
import { Button, Dropdown, Field, InfoLabel, Input, type LabelProps, MessageBar, MessageBarBody, Option, Spinner } from '@fluentui/react-components';
import { EyeOffRegular, EyeRegular } from '@fluentui/react-icons';
import { isHttpsUrl } from '../../../../../core';
import type { ConnectedServicesValues } from '../../../../../hooks';
import { type AzureTranslatorSettings, TRANSLATION_PROVIDERS } from '../../../../../services';
import { useConnectedServicesTabStyles } from '../../../../../styles';

/** A field label with an info button explaining the field. */
const infoLabel = (text: string, info: ReactElement) => ({
    children: (_: unknown, slotProps: LabelProps) => (
        <InfoLabel {...slotProps} info={info}>
            {text}
        </InfoLabel>
    ),
});

/** Props for {@link ConnectedServicesTab}. */
export interface ConnectedServicesTabProps {
    /** The values being edited (from `useConnectedServicesSettings`); `null` while they load. */
    values: ConnectedServicesValues | null;
    /** Changes the values being edited; the settings panel's Save button saves them. */
    onChange: (update: (current: ConnectedServicesValues) => ConnectedServicesValues) => void;
}

/**
 * The content of the settings panel's Connected Services tab: the external services the tool uses. For now, the
 * machine translation service (Translation Services) and, for Azure AI Translator, its Endpoint, Region and Key. The
 * tab only edits the values; the panel's Save button, shown when they changed, saves them. Only Azure AI Translator
 * is implemented; choosing another service says so, and Translate keeps using Azure AI Translator.
 */
export function ConnectedServicesTab({ values, onChange }: ConnectedServicesTabProps) {
    const styles = useConnectedServicesTabStyles();
    const [showKey, setShowKey] = useState(false);

    if (!values) return <Spinner size="small" label="Loading settings…" />;

    const selected = TRANSLATION_PROVIDERS.find((candidate) => candidate.value === values.provider);
    const update = (field: keyof AzureTranslatorSettings) => (_e: unknown, data: { value: string }) =>
        onChange((current) => ({ ...current, azure: { ...current.azure, [field]: data.value } }));
    const endpointInvalid = !isHttpsUrl(values.azure.endpoint);

    return (
        <>
            <Field label="Translation Services" hint="The machine translation service the Translate buttons use.">
                <Dropdown
                    value={selected?.label ?? ''}
                    placeholder="Select a service"
                    selectedOptions={[values.provider]}
                    onOptionSelect={(_e, data) => {
                        const next = TRANSLATION_PROVIDERS.find((candidate) => candidate.value === data.optionValue)?.value;
                        if (next) onChange((current) => ({ ...current, provider: next }));
                    }}
                >
                    {TRANSLATION_PROVIDERS.map((candidate) => (
                        <Option key={candidate.value} value={candidate.value}>
                            {candidate.label}
                        </Option>
                    ))}
                </Dropdown>
            </Field>
            {values.provider !== 'azure' && (
                <MessageBar intent="warning">
                    <MessageBarBody>{selected?.label} isn&apos;t supported yet: Translate still uses Azure AI Translator.</MessageBarBody>
                </MessageBar>
            )}
            {values.provider === 'azure' && (
                <div className={styles.fields}>
                    <Field
                        label={infoLabel(
                            'Endpoint',
                            <>
                                The Text Translation endpoint of your Translator resource (Azure portal, the resource&apos;s Keys and Endpoint page,
                                Web API tab). The global endpoint, <code>https://api.cognitive.microsofttranslator.com</code>, works for every
                                resource.
                            </>,
                        )}
                        validationState={endpointInvalid ? 'error' : 'none'}
                        validationMessage={endpointInvalid ? 'Enter an https URL.' : undefined}
                    >
                        <Input type="url" value={values.azure.endpoint} onChange={update('endpoint')} />
                    </Field>
                    <Field
                        label={infoLabel(
                            'Region',
                            <>
                                The resource&apos;s location, for example <code>westeurope</code> (Keys and Endpoint page, Location/Region). Required
                                for regional and multi-service resources; leave it empty for a global resource.
                            </>,
                        )}
                    >
                        <Input value={values.azure.region} placeholder="westeurope" onChange={update('region')} />
                    </Field>
                    <Field
                        label={infoLabel(
                            'Key',
                            <>
                                KEY 1 or KEY 2 of the resource (Keys and Endpoint page). It&apos;s stored unencrypted in PPTB&apos;s settings for this
                                tool on this computer. Translate needs it.
                            </>,
                        )}
                    >
                        <Input
                            type={showKey ? 'text' : 'password'}
                            value={values.azure.key}
                            autoComplete="off"
                            onChange={update('key')}
                            contentAfter={
                                <Button
                                    appearance="transparent"
                                    size="small"
                                    icon={showKey ? <EyeOffRegular /> : <EyeRegular />}
                                    aria-label={showKey ? 'Hide key' : 'Show key'}
                                    onClick={() => setShowKey((value) => !value)}
                                />
                            }
                        />
                    </Field>
                </div>
            )}
        </>
    );
}
