import { useEffect, useState, type DragEvent } from 'react';
import {
    Body1Strong,
    Button,
    Caption1,
    Dialog,
    DialogActions,
    DialogBody,
    DialogContent,
    DialogSurface,
    DialogTitle,
    MessageBar,
    MessageBarBody,
    Spinner,
    Text,
    mergeClasses,
} from '@fluentui/react-components';
import { FileTypeIcon } from '@fluentui/react-icons-file-type';
import { useImportFileDialogStyles } from '../../../styles';
import type { Site } from '../../../types';

/** Props for {@link ImportFileDialog}. */
export interface ImportFileDialogProps {
    /** Shows the dialog. */
    open: boolean;
    /** The selected site, named in the dialog. */
    site: Site;
    /** True while PPTB's file dialog is open or the workbook is read; disables the drop zone. */
    reading: boolean;
    /** Why the last file can't be imported, or `null`. */
    error: string | null;
    /** Opens PPTB's file dialog (the drop zone's click, Enter or Space). */
    onBrowse: () => void;
    /**
     * Reads a dropped file.
     *
     * @param file - The first file dropped on the zone.
     */
    onDropFile: (file: File) => void;
    onCancel: () => void;
}

// True when the drag carries files (not text or a link dragged from the page).
function hasFiles(event: DragEvent): boolean {
    return Array.from(event.dataTransfer.types).includes('Files');
}

/**
 * The first step of Import: a dialog with a drop zone where the user drops an Excel workbook (.xlsx), or clicks it to
 * pick one in PPTB's file dialog. It names the site and the expected format and shows why a file can't be imported.
 * It only reads the file; the preview that follows lists the changes and confirms them before anything is written.
 */
export function ImportFileDialog({ open, site, reading, error, onBrowse, onDropFile, onCancel }: ImportFileDialogProps) {
    const styles = useImportFileDialogStyles();
    const [dragging, setDragging] = useState(false);

    // While the dialog is open, a file dropped outside the zone is ignored instead of opened by the browser (which
    // would navigate the tool away).
    useEffect(() => {
        if (!open) return;
        const ignore = (event: globalThis.DragEvent) => {
            if (event.dataTransfer && Array.from(event.dataTransfer.types).includes('Files')) {
                event.preventDefault();
                event.dataTransfer.dropEffect = 'none';
            }
        };
        window.addEventListener('dragover', ignore);
        window.addEventListener('drop', ignore);
        return () => {
            window.removeEventListener('dragover', ignore);
            window.removeEventListener('drop', ignore);
        };
    }, [open]);

    const onDragOver = (event: DragEvent<HTMLDivElement>) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        // Keep the window listener above from overriding the drop effect.
        event.stopPropagation();
        event.dataTransfer.dropEffect = reading ? 'none' : 'copy';
        if (!reading) setDragging(true);
    };
    const onDragLeave = (event: DragEvent<HTMLDivElement>) => {
        // Ignore leaving into a child element of the zone.
        if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
        setDragging(false);
    };
    const onDrop = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        event.stopPropagation();
        setDragging(false);
        const file = event.dataTransfer.files[0];
        if (file && !reading) onDropFile(file);
    };

    return (
        <Dialog open={open} onOpenChange={(_e, data) => !data.open && !reading && onCancel()}>
            <DialogSurface>
                <DialogBody>
                    <DialogTitle>Import content snippets</DialogTitle>
                    <DialogContent className={styles.body}>
                        <Text>
                            Choose an Excel workbook to create and update content snippets on site <strong>&apos;{site.name}&apos;</strong>. You see
                            every change before anything is written.
                        </Text>
                        <div
                            role="button"
                            tabIndex={reading ? -1 : 0}
                            aria-disabled={reading}
                            aria-label="Drop an Excel workbook here, or press Enter to browse for one"
                            className={mergeClasses(styles.dropZone, dragging && styles.dragging, reading && styles.busy)}
                            onClick={() => !reading && onBrowse()}
                            onKeyDown={(event) => {
                                if (!reading && (event.key === 'Enter' || event.key === ' ')) {
                                    event.preventDefault();
                                    onBrowse();
                                }
                            }}
                            onDragEnter={onDragOver}
                            onDragOver={onDragOver}
                            onDragLeave={onDragLeave}
                            onDrop={onDrop}
                        >
                            {reading ? (
                                <Spinner size="medium" label="Reading the workbook…" labelPosition="below" />
                            ) : (
                                <>
                                    <FileTypeIcon extension="xlsx" size={48} alt="" />
                                    <Body1Strong>{dragging ? 'Drop the workbook to import it' : 'Drag and drop an Excel workbook here'}</Body1Strong>
                                    <Caption1 className={styles.hint}>or click to browse for a file (.xlsx)</Caption1>
                                </>
                            )}
                        </div>
                        {error && (
                            <MessageBar intent="error">
                                <MessageBarBody>{error}</MessageBarBody>
                            </MessageBar>
                        )}
                        <Caption1 className={styles.hint}>
                            Use the format Export to Excel writes in the Records view: the first worksheet, with Name, Content Snippet Language and
                            Value columns (Display name and Type are optional). Each row is matched to the record with the same name and language.
                        </Caption1>
                    </DialogContent>
                    <DialogActions>
                        <Button appearance="secondary" disabled={reading} onClick={onCancel}>
                            Cancel
                        </Button>
                        <Button appearance="primary" disabled={reading} onClick={onBrowse}>
                            Browse…
                        </Button>
                    </DialogActions>
                </DialogBody>
            </DialogSurface>
        </Dialog>
    );
}
