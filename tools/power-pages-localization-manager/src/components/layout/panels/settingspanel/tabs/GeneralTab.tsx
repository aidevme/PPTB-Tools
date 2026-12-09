import { MessageBar, MessageBarBody, MessageBarTitle } from '@fluentui/react-components';

/**
 * The content of the settings panel's General tab. The tool has no settings yet, so it says so.
 */
export function GeneralTab() {
    return (
        <MessageBar intent="info">
            <MessageBarBody>
                <MessageBarTitle>No settings yet</MessageBarTitle>
                Settings for this tool will appear here.
            </MessageBarBody>
        </MessageBar>
    );
}
