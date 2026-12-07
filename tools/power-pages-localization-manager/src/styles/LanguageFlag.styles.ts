import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `LanguageFlag`. */
export const useLanguageFlagStyles = makeStyles({
    // The flag fills its 4:3 box (wider or narrower flags are cropped a little), with rounded corners and a hairline
    // outline so white flag edges stay visible on white backgrounds.
    flag: {
        flexShrink: 0,
        display: 'block',
        objectFit: 'cover',
        borderRadius: tokens.borderRadiusMedium,
        boxShadow: `0 0 0 ${tokens.strokeWidthThin} ${tokens.colorNeutralStroke2}, ${tokens.shadow2}`,
    },
});
