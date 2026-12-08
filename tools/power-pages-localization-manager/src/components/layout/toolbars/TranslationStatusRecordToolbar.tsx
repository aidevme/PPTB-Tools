import { Toolbar, ToolbarButton, ToolbarDivider, Tooltip } from '@fluentui/react-components';
import { ArrowClockwiseRegular, ArrowLeftRegular, RenameRegular, TranslateRegular } from '@fluentui/react-icons';
import { useContentSnippetFormToolbarStyles } from '../../../styles';

/** Props for {@link TranslationStatusRecordToolbar}. */
export interface TranslationStatusRecordToolbarProps {
    /** True when the snippet has an active version to translate from. */
    canTranslate: boolean;
    /** True while a write or a reload runs; disables the buttons, like on the content snippet record page. */
    busy: boolean;
    /** Back to the Translation status list. */
    onBack: () => void;
    /** Opens the Translate dialog for the snippet. */
    onTranslate: () => void;
    /** Opens the Rename dialog for every language version of the snippet. */
    onRename: () => void;
    /** Reloads the site's content snippets. */
    onRefresh: () => void;
}

/**
 * The command bar of the translation status record page, like the one on a model-driven app form: Back, Translate,
 * Rename and Refresh. Translate and Rename only open their dialogs, which confirm every write; nothing is written from
 * here. Uses the content snippet form's command bar styles, so both record pages look the same.
 */
export function TranslationStatusRecordToolbar({ canTranslate, busy, onBack, onTranslate, onRename, onRefresh }: TranslationStatusRecordToolbarProps) {
    const styles = useContentSnippetFormToolbarStyles();
    return (
        <Toolbar className={styles.root} aria-label="Translation status record commands" size="medium">
            <Tooltip content="Go back to the translation status list." relationship="description" withArrow>
                <ToolbarButton icon={<ArrowLeftRegular />} disabled={busy} onClick={onBack} aria-label="Back" />
            </Tooltip>
            <ToolbarDivider />
            <Tooltip
                content={
                    canTranslate
                        ? 'Translate the snippet into another site language. You review the translation before it is saved.'
                        : 'The snippet has no active version to translate from.'
                }
                relationship="description"
                withArrow
            >
                <ToolbarButton icon={<TranslateRegular />} disabled={busy || !canTranslate} onClick={onTranslate}>
                    Translate
                </ToolbarButton>
            </Tooltip>
            <Tooltip
                content="Rename every language version of the snippet. You confirm the list of records first."
                relationship="description"
                withArrow
            >
                <ToolbarButton icon={<RenameRegular />} disabled={busy} onClick={onRename}>
                    Rename
                </ToolbarButton>
            </Tooltip>
            <ToolbarDivider />
            <Tooltip content="Reload the content snippets of the selected site." relationship="description" withArrow>
                <ToolbarButton icon={<ArrowClockwiseRegular />} disabled={busy} onClick={onRefresh}>
                    Refresh
                </ToolbarButton>
            </Tooltip>
        </Toolbar>
    );
}
