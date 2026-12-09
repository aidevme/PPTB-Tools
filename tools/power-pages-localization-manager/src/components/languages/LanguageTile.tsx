import { Badge, Caption1, Text, Tooltip, mergeClasses } from '@fluentui/react-components';
import { StarFilled } from '@fluentui/react-icons';
import { formatCultureCode } from '../../core';
import { useLanguageTileStyles } from '../../styles';
import type { EnvironmentLanguage } from '../../types';
import { LanguageFlag } from '../shared/LanguageFlag';

/** Props for {@link LanguageTile}. */
export interface LanguageTileProps {
    /** The environment language to show. */
    language: EnvironmentLanguage;
}

/**
 * One environment language as a tile: the flag of its country (`LanguageFlag`), the language name, the culture code
 * and the LCID. The base language gets a brand accent and a Base badge.
 */
export function LanguageTile({ language }: LanguageTileProps) {
    const styles = useLanguageTileStyles();
    const code = language.code ? formatCultureCode(language.code) : null;
    const label = language.name ?? 'Unknown language';

    return (
        <div
            className={mergeClasses(styles.tile, language.isBase && styles.base)}
            role="listitem"
            aria-label={`${label}${language.isBase ? ', base language' : ''}`}
        >
            <LanguageFlag code={code} size={40} fallbackId={String(language.lcid)} />
            <div className={styles.text}>
                <div className={styles.nameRow}>
                    <Text className={mergeClasses(styles.name, !language.name && styles.unknown)} title={label}>
                        {label}
                    </Text>
                    {language.isBase && (
                        <Tooltip
                            content="The environment's base language, set when the environment was created; it can't be changed."
                            relationship="description"
                            withArrow
                        >
                            <Badge appearance="filled" color="brand" size="small" icon={<StarFilled />}>
                                Base
                            </Badge>
                        </Tooltip>
                    )}
                </div>
                <div className={styles.meta}>
                    {code && <span className={styles.code}>{code}</span>}
                    <Caption1>LCID {language.lcid}</Caption1>
                </div>
            </div>
        </div>
    );
}
