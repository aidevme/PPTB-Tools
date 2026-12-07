import { useState } from 'react';
import { Field, Tab, TabList, Textarea, Tooltip, mergeClasses, type TextareaProps } from '@fluentui/react-components';
import { bundleIcon, CodeBlockFilled, CodeBlockRegular, CodeFilled, CodeRegular, EyeFilled, EyeRegular } from '@fluentui/react-icons';
import { useValueEditorStyles } from '../../styles';
import type { SnippetType } from '../../types';
import { HtmlCodeView } from './HtmlCodeView';
import { HtmlPreview } from './HtmlPreview';

// Tab icons: outlined, filled on the selected tab.
const SourceIcon = bundleIcon(CodeFilled, CodeRegular);
const FormattedIcon = bundleIcon(CodeBlockFilled, CodeBlockRegular);
const PreviewIcon = bundleIcon(EyeFilled, EyeRegular);

/** Props for {@link ValueEditor}. */
export interface ValueEditorProps {
    /** Field label. */
    label: string;
    /** The value. */
    value: string;
    /** The snippet type: HTML gets a monospace editor, a Formatted tab (read-only, highlighted code) and a Preview tab (FR-52). */
    type: SnippetType;
    /** Called with the new value; omit for a read-only view. */
    onChange?: (value: string) => void;
    /** Validation message. */
    validationMessage?: string;
    /** Marks the field as required. */
    required?: boolean;
    /** `horizontal` puts the label beside the text box, as on a model-driven form. Defaults to `vertical`. */
    orientation?: 'vertical' | 'horizontal';
    /** The text box appearance. Defaults to `outline`. */
    appearance?: TextareaProps['appearance'];
    /** Extra class for the field (for example to set the label column width in the horizontal layout). */
    fieldClassName?: string;
    /** Extra class for the Source/Preview tabs and the preview (for example to line them up with the text box). */
    indentClassName?: string;
}

/**
 * Edits or shows a snippet value: a text box for Text snippets; for HTML snippets, Source (the text box), Formatted
 * (the value beautified and syntax-highlighted, read-only) and Preview (rendered in a sandboxed frame) tabs.
 */
export function ValueEditor({
    label,
    value,
    type,
    onChange,
    validationMessage,
    required,
    orientation = 'vertical',
    appearance = 'outline',
    fieldClassName,
    indentClassName,
}: ValueEditorProps) {
    const styles = useValueEditorStyles();
    const [tab, setTab] = useState<'source' | 'formatted' | 'preview'>('source');
    const readOnly = !onChange;
    const showPreview = type === 'html' && tab === 'preview';
    const showFormatted = type === 'html' && tab === 'formatted';

    return (
        <div className={styles.root}>
            {type === 'html' && (
                <TabList
                    className={indentClassName}
                    size="small"
                    selectedValue={tab}
                    onTabSelect={(_e, data) => setTab(data.value as 'source' | 'formatted' | 'preview')}
                >
                    <Tooltip content={readOnly ? 'The HTML as stored.' : 'Edit the HTML as stored.'} relationship="description" withArrow>
                        <Tab value="source" icon={<SourceIcon />}>
                            Source
                        </Tab>
                    </Tooltip>
                    <Tooltip
                        content="The HTML indented and colour-highlighted, for reading. Read-only; the stored value isn't changed."
                        relationship="description"
                        withArrow
                    >
                        <Tab value="formatted" icon={<FormattedIcon />}>
                            Formatted
                        </Tab>
                    </Tooltip>
                    <Tooltip
                        content="The HTML rendered as a page, without running scripts. Liquid tags show as text: only Power Pages evaluates them."
                        relationship="description"
                        withArrow
                    >
                        <Tab value="preview" icon={<PreviewIcon />}>
                            Preview
                        </Tab>
                    </Tooltip>
                </TabList>
            )}
            {showFormatted ? (
                <div className={indentClassName}>
                    <HtmlCodeView html={value} label={`${label}, formatted`} />
                </div>
            ) : showPreview ? (
                <div className={indentClassName}>
                    <HtmlPreview html={value} title={`${label} preview`} />
                </div>
            ) : (
                <Field
                    className={fieldClassName}
                    label={label}
                    required={required}
                    orientation={orientation}
                    validationMessage={validationMessage}
                    validationState={validationMessage ? 'error' : 'none'}
                >
                    <Textarea
                        appearance={appearance}
                        className={mergeClasses(styles.textarea, type === 'html' && styles.code)}
                        value={value}
                        readOnly={readOnly}
                        resize="vertical"
                        onChange={(_e, data) => onChange?.(data.value)}
                    />
                </Field>
            )}
        </div>
    );
}
