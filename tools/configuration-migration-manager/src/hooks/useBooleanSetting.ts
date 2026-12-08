import { useCallback, useEffect, useState } from 'react';
import { readSetting, writeSetting } from '../services';

/**
 * A yes/no preference stored in PPTB's tool settings, for example a dismissed tip. Starts as `initial` and switches to
 * the stored value once it's read; setting it updates the state at once and saves it in the background.
 *
 * @param key - The setting key (see `SETTING_KEYS`).
 * @param initial - The value until the stored one is read, and when none is stored.
 * @returns The value and a function that changes and saves it.
 */
export function useBooleanSetting(key: string, initial: boolean): [boolean, (value: boolean) => void] {
    const [value, setValue] = useState(initial);

    useEffect(() => {
        let cancelled = false;
        void readSetting(key).then((stored) => {
            if (!cancelled && typeof stored === 'boolean') setValue(stored);
        });
        return () => {
            cancelled = true;
        };
    }, [key]);

    const update = useCallback(
        (next: boolean) => {
            setValue(next);
            void writeSetting(key, next);
        },
        [key],
    );

    return [value, update];
}
