import { Toolbar, ToolbarButton, ToolbarDivider, Tooltip } from '@fluentui/react-components';
import { AddRegular, ArrowClockwiseRegular, ArrowLeftRegular, DeleteRegular, SaveArrowRightRegular, SaveRegular } from '@fluentui/react-icons';
import { useContentSnippetFormToolbarStyles } from '../../../styles';

/** Props for {@link ContentSnippetFormToolbar}. */
export interface ContentSnippetFormToolbarProps {
    /** True when the form has valid changes to save. */
    canSave: boolean;
    /** True when the page shows an existing record (Delete needs one). */
    canDelete: boolean;
    /** True while a write or a reload runs; disables every button except Back. */
    busy: boolean;
    /** Back to the list (asks first when there are unsaved changes). */
    onBack: () => void;
    /** Saves after a confirmation and stays on the record. */
    onSave: () => void;
    /** Saves after a confirmation and goes back to the list. */
    onSaveAndClose: () => void;
    /** Starts a new snippet (asks first when there are unsaved changes). */
    onNew: () => void;
    /** Opens the delete confirmation for this record. */
    onDelete: () => void;
    /** Reloads the record from Dataverse (asks first when there are unsaved changes). */
    onRefresh: () => void;
}

/**
 * The command bar of the content snippet record page, like the one on a model-driven app form: Back, Save, Save &
 * Close, New, Delete and Refresh. Save and Delete only open confirmations; nothing is written from here.
 */
export function ContentSnippetFormToolbar({
    canSave,
    canDelete,
    busy,
    onBack,
    onSave,
    onSaveAndClose,
    onNew,
    onDelete,
    onRefresh,
}: ContentSnippetFormToolbarProps) {
    const styles = useContentSnippetFormToolbarStyles();
    const saveHint = canSave ? '' : ' Change a field first; every required field must be valid.';
    return (
        <Toolbar className={styles.root} aria-label="Content snippet record commands" size="medium">
            <Tooltip content="Go back to the content snippet list." relationship="description" withArrow>
                <ToolbarButton icon={<ArrowLeftRegular />} disabled={busy} onClick={onBack} aria-label="Back" />
            </Tooltip>
            <ToolbarDivider />
            <Tooltip content={`Save the changes and stay on this record. You confirm them first.${saveHint}`} relationship="description" withArrow>
                <ToolbarButton icon={<SaveRegular />} disabled={busy || !canSave} onClick={onSave}>
                    Save
                </ToolbarButton>
            </Tooltip>
            <Tooltip content={`Save the changes and go back to the list. You confirm them first.${saveHint}`} relationship="description" withArrow>
                <ToolbarButton icon={<SaveArrowRightRegular />} disabled={busy || !canSave} onClick={onSaveAndClose}>
                    Save &amp; Close
                </ToolbarButton>
            </Tooltip>
            <Tooltip content="Start a new content snippet on the selected site." relationship="description" withArrow>
                <ToolbarButton icon={<AddRegular />} disabled={busy} onClick={onNew}>
                    New
                </ToolbarButton>
            </Tooltip>
            <Tooltip
                content={
                    canDelete
                        ? 'Delete this record from Dataverse. You confirm it first.'
                        : "A new snippet isn't saved yet, so there's nothing to delete."
                }
                relationship="description"
                withArrow
            >
                <ToolbarButton
                    icon={<DeleteRegular />}
                    disabled={busy || !canDelete}
                    className={canDelete && !busy ? styles.danger : undefined}
                    onClick={onDelete}
                >
                    Delete
                </ToolbarButton>
            </Tooltip>
            <ToolbarDivider />
            <Tooltip content="Reload this record from Dataverse." relationship="description" withArrow>
                <ToolbarButton icon={<ArrowClockwiseRegular />} disabled={busy} onClick={onRefresh}>
                    Refresh
                </ToolbarButton>
            </Tooltip>
        </Toolbar>
    );
}
