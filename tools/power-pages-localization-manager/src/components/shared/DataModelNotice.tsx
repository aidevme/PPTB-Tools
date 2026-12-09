import { MessageBar, MessageBarBody, MessageBarTitle } from '@fluentui/react-components';

/**
 * Shown in the Portal details card when the selected site uses the standard data model: the tool reads and writes
 * only the enhanced data model (`mspp_*` tables) for now, so the other cards show nothing for the site.
 */
export function DataModelNotice() {
    return (
        <MessageBar intent="info">
            <MessageBarBody>
                <MessageBarTitle>Standard data model isn&apos;t supported yet</MessageBarTitle>
                This site uses the standard data model. This tool works with sites on the enhanced data model; select another site.
            </MessageBarBody>
        </MessageBar>
    );
}
