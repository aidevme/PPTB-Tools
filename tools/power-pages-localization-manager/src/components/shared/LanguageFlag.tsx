import { useState } from 'react';
import { Avatar } from '@fluentui/react-components';
import { flagUrl } from '../../core';
import { useLanguageFlagStyles } from '../../styles';

// Fallback avatar sizes Fluent supports; the smallest one at least as tall as the flag is used.
const AVATAR_SIZES = [16, 20, 24, 28, 32] as const;

/** Props for {@link LanguageFlag}. */
export interface LanguageFlagProps {
    /** The language's culture code, for example `de-DE`; its country picks the flag. */
    code: string | null;
    /** The flag width in pixels; the height is three quarters of it. Defaults to 40. */
    size?: number;
    /** Text for the fallback avatar's color, when there's no code. */
    fallbackId?: string;
}

/**
 * The flag of a language's country, from Flagpedia's flag CDN (`https://flagcdn.com`). Decorative: the language name
 * is always shown next to it. When the culture code names no country (for example `en`) or the image doesn't load,
 * it shows a colored avatar with the language part of the code instead.
 */
export function LanguageFlag({ code, size = 40, fallbackId }: LanguageFlagProps) {
    const styles = useLanguageFlagStyles();
    const [failed, setFailed] = useState(false);
    const url = flagUrl(code);
    const height = Math.round((size * 3) / 4);

    if (!url || failed) {
        const initials = (code ?? fallbackId ?? '?').split(/[-_]/)[0].slice(0, 3).toUpperCase();
        return (
            <Avatar
                shape="square"
                size={AVATAR_SIZES.find((candidate) => candidate >= height) ?? 32}
                color="colorful"
                idForColor={code ?? fallbackId}
                initials={initials}
                aria-hidden="true"
            />
        );
    }
    return (
        <img
            className={styles.flag}
            src={url}
            width={size}
            height={height}
            alt=""
            aria-hidden="true"
            loading="lazy"
            onError={() => setFailed(true)}
        />
    );
}
