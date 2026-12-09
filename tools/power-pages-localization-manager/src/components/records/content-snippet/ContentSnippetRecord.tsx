import { useState } from 'react';
import {
    Button,
    Card,
    Checkbox,
    Dropdown,
    Field,
    FieldContextProvider,
    Input,
    mergeClasses,
    MessageBar,
    MessageBarActions,
    MessageBarBody,
    Option,
    Subtitle1,
    Tag,
} from '@fluentui/react-components';
import { GlobeRegular, LocalLanguageRegular } from '@fluentui/react-icons';
import {
    ALL_LANGUAGES_LABEL,
    siteLanguageLabel,
    SNIPPET_DISPLAY_NAME_MAX_LENGTH,
    SNIPPET_NAME_MAX_LENGTH,
    typeLabel,
    type DraftErrors,
} from '../../../core';
import { useContentSnippetRecordStyles } from '../../../styles';
import type { ContentSnippet, Site, SiteLanguage, SnippetDraft, SnippetType } from '../../../types';
import { LanguageFlag } from '../../shared/LanguageFlag';
import { SnippetTypeIcon } from '../../shared/SnippetTypeIcon';
import { ValueEditor } from '../../shared/ValueEditor';

/** Props for {@link ContentSnippetRecord}. */
export interface ContentSnippetRecordProps {
    /** The values in the form. */
    draft: SnippetDraft;
    /** True for an existing version: the name and language are read-only. */
    isEdit: boolean;
    /** The validation errors of the draft (from `validateDraft`). */
    errors: DraftErrors;
    /** True once the user changed a field or tried to save; until then a missing name isn't flagged. */
    touched: boolean;
    /** The label of the draft's language, for the title and the read-only language field. */
    languageText: string;
    /** The selected site, shown in the Website field. */
    site: Site;
    /** The site's active languages, offered for a new snippet. */
    activeLanguages: readonly SiteLanguage[];
    /** The existing record with the same name and language, when creating one would duplicate it. */
    duplicate?: ContentSnippet;
    /** True when the name already exists in other languages (a hint to translate instead). */
    existsElsewhere: boolean;
    /** The error of the last failed save, if any. */
    error: string | null;
    /** Applies changed fields to the draft. */
    onChange: (patch: Partial<SnippetDraft>) => void;
    /** Opens the duplicate record instead. */
    onOpenExisting: (snippet: ContentSnippet) => void;
}

const ALL = '__all__';

/**
 * The content snippet form, laid out like the model-driven form: labels beside the fields in a first card (Name,
 * Website, Display Name, Type, Content Snippet Language) and the value in a second card, with the validation
 * messages, the duplicate warning and the last save error. The website is the selected site and can't be changed
 * here; the language can be chosen only for a new snippet. A "Same as Name" checkbox next to Display Name copies the
 * name into it (and keeps it in step while checked); unchecking clears it. Presentational apart from that checkbox;
 * `ContentSnippetApp` holds the draft and saves it.
 */
export function ContentSnippetRecord({
    draft,
    isEdit,
    errors,
    touched,
    languageText,
    site,
    activeLanguages,
    duplicate,
    existsElsewhere,
    error,
    onChange,
    onOpenExisting,
}: ContentSnippetRecordProps) {
    const styles = useContentSnippetRecordStyles();
    // "Same as Name": checked when the display name already equals the name. While checked, the display name follows
    // the name and can't be typed in; unchecking clears it.
    const [sameAsName, setSameAsName] = useState(() => draft.displayName !== '' && draft.displayName === draft.name);
    const selectedLanguage = activeLanguages.find((language) => language.id === draft.languageId) ?? null;
    // A language option: its flag, or a globe for All languages (no language), then its name.
    const languageOption = (language: SiteLanguage | null, label: string) => (
        <span className={styles.option}>
            {language ? (
                <LanguageFlag code={language.code} size={20} fallbackId={String(language.lcid)} />
            ) : (
                <GlobeRegular className={styles.optionIcon} aria-hidden="true" />
            )}
            <span className={styles.optionText}>{label}</span>
        </span>
    );
    return (
        <div className={styles.root}>
            <Subtitle1 as="h2">{isEdit ? `Edit content snippet (${languageText})` : 'New content snippet'}</Subtitle1>
            {error && (
                <MessageBar intent="error">
                    <MessageBarBody>{error}</MessageBarBody>
                </MessageBar>
            )}
            <Card className={styles.card}>
                <Field
                    className={styles.field}
                    label="Name"
                    orientation="horizontal"
                    required
                    hint={isEdit ? 'Use Rename to change the name of every language version.' : 'Templates reference the snippet by this name.'}
                    validationMessage={touched || isEdit ? errors.name : undefined}
                >
                    <Input
                        appearance="filled-darker"
                        value={draft.name}
                        readOnly={isEdit}
                        maxLength={SNIPPET_NAME_MAX_LENGTH}
                        onChange={(_e, data) => onChange(sameAsName ? { name: data.value, displayName: data.value } : { name: data.value })}
                    />
                </Field>
                <Field className={styles.field} label="Website" orientation="horizontal" required hint="The selected site; it can't be changed here.">
                    <div className={styles.lookup}>
                        <Tag size="small" appearance="brand" icon={<GlobeRegular />}>
                            {site.name}
                        </Tag>
                    </div>
                </Field>
                <Field className={styles.field} label="Display Name" orientation="horizontal" validationMessage={errors.displayName}>
                    {(fieldProps) => (
                        <div className={mergeClasses(styles.inlineRow, styles.narrow)}>
                            <Input
                                {...fieldProps}
                                className={styles.inlineInput}
                                appearance="filled-darker"
                                value={draft.displayName}
                                readOnly={sameAsName}
                                maxLength={SNIPPET_DISPLAY_NAME_MAX_LENGTH}
                                onChange={(_e, data) => onChange({ displayName: data.value })}
                            />
                            {/* Outside the Field's context: otherwise the checkbox takes the Display Name input's id and label. */}
                            <FieldContextProvider value={undefined}>
                                <Checkbox
                                    className={styles.inlineCheckbox}
                                    label="Same as Name"
                                    checked={sameAsName}
                                    onChange={(_e, data) => {
                                        const checked = data.checked === true;
                                        setSameAsName(checked);
                                        onChange({ displayName: checked ? draft.name : '' });
                                    }}
                                />
                            </FieldContextProvider>
                        </div>
                    )}
                </Field>
                <Field className={styles.field} label="Type" orientation="horizontal">
                    <Dropdown
                        className={styles.narrow}
                        appearance="filled-darker"
                        value={typeLabel(draft.type)}
                        selectedOptions={[draft.type]}
                        // The selected type as its file type icon and name, like the options and the list.
                        button={{ children: <SnippetTypeIcon type={draft.type} showLabel /> }}
                        onOptionSelect={(_e, data) => onChange({ type: (data.optionValue ?? 'text') as SnippetType })}
                    >
                        <Option value="text" text={typeLabel('text')}>
                            <SnippetTypeIcon type="text" showLabel />
                        </Option>
                        <Option value="html" text={typeLabel('html')}>
                            <SnippetTypeIcon type="html" showLabel />
                        </Option>
                    </Dropdown>
                </Field>
                <Field className={styles.field} label="Content Snippet Language" orientation="horizontal">
                    {isEdit ? (
                        <div className={mergeClasses(styles.lookup, styles.narrow)}>
                            <Tag size="small" appearance="brand" icon={<LocalLanguageRegular />}>
                                {languageText}
                            </Tag>
                        </div>
                    ) : (
                        <Dropdown
                            className={styles.narrow}
                            appearance="filled-darker"
                            value={languageText}
                            selectedOptions={[draft.languageId ?? ALL]}
                            // The selected language with its flag (a globe for All languages), like the options.
                            button={{ children: languageOption(selectedLanguage, languageText) }}
                            onOptionSelect={(_e, data) => onChange({ languageId: data.optionValue === ALL ? null : (data.optionValue ?? null) })}
                        >
                            <Option value={ALL} text={ALL_LANGUAGES_LABEL}>
                                {languageOption(null, ALL_LANGUAGES_LABEL)}
                            </Option>
                            {activeLanguages.map((language) => (
                                <Option key={language.id} value={language.id} text={siteLanguageLabel(language)}>
                                    {languageOption(language, siteLanguageLabel(language))}
                                </Option>
                            ))}
                        </Dropdown>
                    )}
                </Field>
                {duplicate && (
                    <MessageBar intent="error">
                        <MessageBarBody>
                            A snippet named '{draft.name.trim()}' already exists in {languageText}.
                        </MessageBarBody>
                        <MessageBarActions>
                            <Button onClick={() => onOpenExisting(duplicate)}>Open it</Button>
                        </MessageBarActions>
                    </MessageBar>
                )}
                {existsElsewhere && (
                    <MessageBar intent="info">
                        <MessageBarBody>This name exists in other languages. Consider Translate on the existing snippet instead.</MessageBarBody>
                    </MessageBar>
                )}
            </Card>
            <Card className={styles.card}>
                <ValueEditor
                    label="Value"
                    required
                    orientation="horizontal"
                    appearance="filled-darker"
                    fieldClassName={styles.field}
                    indentClassName={styles.indent}
                    type={draft.type}
                    value={draft.value}
                    validationMessage={errors.value}
                    onChange={(value) => onChange({ value })}
                />
            </Card>
        </div>
    );
}
