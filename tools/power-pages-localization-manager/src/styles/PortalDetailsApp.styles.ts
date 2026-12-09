import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `PortalDetailsApp`, the site and data model selection card. */
export const usePortalDetailsAppStyles = makeStyles({
    // The icon in a brand-tinted circle, left of the title (like the other section cards).
    headerIcon: {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '40px',
        height: '40px',
        borderRadius: tokens.borderRadiusCircular,
        backgroundColor: tokens.colorBrandBackground2,
        color: tokens.colorBrandForeground2,
        fontSize: '22px',
    },
    titleRow: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
        flexWrap: 'wrap',
    },
    hint: {
        color: tokens.colorNeutralForeground3,
    },
    body: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalL,
    },
    // The selected site's details: read-only fields side by side; they wrap on narrow widths.
    details: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'flex-start',
        gap: tokens.spacingHorizontalL,
    },
    languageField: {
        width: '300px',
        maxWidth: '100%',
    },
    // Wide enough for its "Number of Active Language(s)" InfoLabel, so the gap to Website ID matches the others.
    countField: {
        width: '230px',
    },
    idField: {
        width: '340px',
        maxWidth: '100%',
    },
    urlField: {
        flexGrow: 1,
        minWidth: '280px',
        maxWidth: '520px',
    },
    code: {
        fontFamily: tokens.fontFamilyMonospace,
    },
});
