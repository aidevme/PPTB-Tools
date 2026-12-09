import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `SnippetDetailDrawer`. */
export const useSnippetDetailDrawerStyles = makeStyles({
    title: {
        fontFamily: tokens.fontFamilyMonospace,
        overflowWrap: 'anywhere',
    },
    actions: {
        display: 'flex',
        gap: tokens.spacingHorizontalS,
        flexWrap: 'wrap',
        marginBottom: tokens.spacingVerticalM,
    },
    versions: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalM,
    },
    versionHeader: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
        flexWrap: 'wrap',
    },
    meta: {
        color: tokens.colorNeutralForeground3,
    },
    value: {
        whiteSpace: 'pre-wrap',
        overflowWrap: 'anywhere',
        fontFamily: tokens.fontFamilyBase,
        margin: 0,
        padding: tokens.spacingHorizontalS,
        backgroundColor: tokens.colorNeutralBackground2,
        borderRadius: tokens.borderRadiusMedium,
        maxHeight: '240px',
        overflowY: 'auto',
    },
    empty: {
        fontStyle: 'italic',
        color: tokens.colorNeutralForeground3,
    },
    missingList: {
        display: 'flex',
        gap: tokens.spacingHorizontalS,
        flexWrap: 'wrap',
        alignItems: 'center',
    },
});
