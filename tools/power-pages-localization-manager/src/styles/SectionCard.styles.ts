import { makeStyles, shorthands, tokens } from '@fluentui/react-components';

/**
 * Shared styles for the page's section cards (Environment languages, Portal languages, Content snippets): on hover
 * the shadow deepens and the border takes a brand tint. No lift: the cards are large, and moving them would shift
 * the content under the pointer.
 */
export const useSectionCardStyles = makeStyles({
    card: {
        border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
        boxShadow: tokens.shadow4,
        transitionProperty: 'box-shadow, border-color',
        transitionDuration: tokens.durationNormal,
        transitionTimingFunction: tokens.curveEasyEase,
        ':hover': {
            boxShadow: tokens.shadow16,
            ...shorthands.borderColor(tokens.colorBrandStroke2),
        },
        '@media (prefers-reduced-motion: reduce)': {
            transitionDuration: '0s',
        },
    },
});
