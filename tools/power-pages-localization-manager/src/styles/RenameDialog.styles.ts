import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `RenameDialog`. */
export const useRenameDialogStyles = makeStyles({
    content: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalM,
    },
    list: {
        margin: 0,
        paddingLeft: tokens.spacingHorizontalXL,
    },
});
