import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for `ChangeList`. */
export const useChangeListStyles = makeStyles({
    root: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalM,
    },
    change: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXS,
    },
    columns: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: tokens.spacingHorizontalS,
    },
    before: {
        whiteSpace: 'pre-wrap',
        overflowWrap: 'anywhere',
        margin: 0,
        padding: tokens.spacingHorizontalS,
        borderRadius: tokens.borderRadiusMedium,
        backgroundColor: tokens.colorPaletteRedBackground1,
        maxHeight: '180px',
        overflowY: 'auto',
        fontFamily: tokens.fontFamilyBase,
    },
    after: {
        whiteSpace: 'pre-wrap',
        overflowWrap: 'anywhere',
        margin: 0,
        padding: tokens.spacingHorizontalS,
        borderRadius: tokens.borderRadiusMedium,
        backgroundColor: tokens.colorPaletteGreenBackground1,
        maxHeight: '180px',
        overflowY: 'auto',
        fontFamily: tokens.fontFamilyBase,
    },
    caption: {
        color: tokens.colorNeutralForeground3,
    },
});
