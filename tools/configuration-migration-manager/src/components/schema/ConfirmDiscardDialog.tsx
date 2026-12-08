import { Button, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle } from '@fluentui/react-components';

/** Props for {@link ConfirmDiscardDialog}. */
export interface ConfirmDiscardDialogProps {
    open: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

/** Asks before an action that loses the schema's unsaved changes (leaving, starting over, loading another file). */
export function ConfirmDiscardDialog({ open, onConfirm, onCancel }: ConfirmDiscardDialogProps) {
    return (
        <Dialog open={open} onOpenChange={(_, data) => !data.open && onCancel()}>
            <DialogSurface>
                <DialogBody>
                    <DialogTitle>Discard unsaved changes?</DialogTitle>
                    <DialogContent>The schema has changes that aren’t saved to a file. They’ll be lost.</DialogContent>
                    <DialogActions>
                        <Button appearance="primary" onClick={onConfirm}>
                            Discard changes
                        </Button>
                        <Button onClick={onCancel}>Keep editing</Button>
                    </DialogActions>
                </DialogBody>
            </DialogSurface>
        </Dialog>
    );
}
