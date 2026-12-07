import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `ConnectedServicesTab`. */
export const useConnectedServicesTabStyles = makeStyles({
    // The service's connection fields (Endpoint, Region, Key), stacked.
    fields: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalL,
    },
});
