import type { ReactNode } from 'react';
import { Button, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, Spinner } from '@fluentui/react-components';

/** Props for {@link ConfirmDialog}. */
export interface ConfirmDialogProps {
    open: boolean;
    title: string;
    /** What will happen, naming the target and scope. */
    children: ReactNode;
    /** Label of the confirm button. */
    confirmLabel: string;
    /** Label of the cancel button. */
    cancelLabel?: string;
    /** Disables the buttons and shows a spinner on confirm. */
    busy?: boolean;
    /** Disables the confirm button, for example when there's nothing to write. */
    confirmDisabled?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

/** A modal confirmation used before every write and before discarding unsaved changes. */
export function ConfirmDialog({ open, title, children, confirmLabel, cancelLabel = 'Cancel', busy, confirmDisabled, onConfirm, onCancel }: ConfirmDialogProps) {
    return (
        <Dialog open={open} modalType="alert" onOpenChange={(_e, data) => !data.open && !busy && onCancel()}>
            <DialogSurface>
                <DialogBody>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogContent>{children}</DialogContent>
                    <DialogActions>
                        <Button appearance="secondary" disabled={busy} onClick={onCancel}>
                            {cancelLabel}
                        </Button>
                        <Button appearance="primary" disabled={busy || confirmDisabled} icon={busy ? <Spinner size="tiny" /> : undefined} onClick={onConfirm}>
                            {confirmLabel}
                        </Button>
                    </DialogActions>
                </DialogBody>
            </DialogSurface>
        </Dialog>
    );
}
