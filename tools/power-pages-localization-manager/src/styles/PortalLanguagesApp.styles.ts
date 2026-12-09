import { makeStyles, shorthands, tokens } from '@fluentui/react-components';

/** Styles for `PortalLanguagesApp`, the placeholder for adding languages to a site. */
export const usePortalLanguagesAppStyles = makeStyles({
    // The globe icon in a brand-tinted circle, left of the title (like the Environment languages card).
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
    group: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalS,
    },
    // Language cards, used by both groups: a grid of small rows (flag, name and code, then a badge or Add button).
    candidates: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
        gap: tokens.spacingHorizontalS,
    },
    candidate: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: tokens.spacingHorizontalS,
        padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalM}`,
        borderRadius: tokens.borderRadiusMedium,
        border: `${tokens.strokeWidthThin} dashed ${tokens.colorNeutralStroke1}`,
        backgroundColor: tokens.colorNeutralBackground2,
        // Hover: a small lift, a deeper shadow and a brand-tinted border (no movement with reduced motion).
        transitionProperty: 'box-shadow, border-color, transform',
        transitionDuration: tokens.durationFast,
        transitionTimingFunction: tokens.curveEasyEase,
        ':hover': {
            boxShadow: tokens.shadow8,
            transform: 'translateY(-1px)',
            ...shorthands.borderColor(tokens.colorBrandStroke2),
        },
        '@media (prefers-reduced-motion: reduce)': {
            transitionDuration: '0s',
            ':hover': {
                transform: 'none',
            },
        },
    },
    // A language the site uses: solid border on the card background, instead of the dashed "available" look.
    onSite: {
        border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
        backgroundColor: tokens.colorNeutralBackground1,
        ':focus-visible': {
            outline: `${tokens.strokeWidthThick} solid ${tokens.colorStrokeFocus2}`,
            outlineOffset: '1px',
        },
    },
    // The site's default language.
    onSiteDefault: {
        border: `${tokens.strokeWidthThin} solid ${tokens.colorBrandStroke2}`,
        backgroundColor: tokens.colorBrandBackground2,
        ':hover': {
            ...shorthands.borderColor(tokens.colorBrandStroke1),
        },
    },
    candidateText: {
        display: 'flex',
        flexDirection: 'column',
        flexGrow: 1,
        minWidth: 0,
    },
    code: {
        fontFamily: tokens.fontFamilyMonospace,
        color: tokens.colorNeutralForeground3,
    },
});
