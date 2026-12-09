import type { ElementType } from 'react';
import { InfoLabel, type LabelProps } from '@fluentui/react-components';

/**
 * A `label` slot value that shows `text` with an info button explaining it, for a `Field`, `Radio` or `Checkbox`. The
 * info button sits next to the label, not inside it, so clicking it doesn't select the radio or toggle the checkbox.
 *
 * @param text - The label.
 * @param info - What the info button shows.
 * @returns The value for the control's `label` prop.
 */
export function infoLabel(text: string, info: string) {
    return {
        children: (_: ElementType, labelProps: LabelProps) => (
            <InfoLabel {...labelProps} info={info}>
                {text}
            </InfoLabel>
        ),
    };
}
