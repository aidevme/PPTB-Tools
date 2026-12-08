import { useMemo, useState } from 'react';
import { Combobox, Option, type ComboboxProps } from '@fluentui/react-components';

/** How many characters the user types before the options are filtered. */
export const SEARCH_MIN_LENGTH = 3;

/** An option of {@link SearchableMultiSelect}. */
export interface SearchableOption {
    value: string;
    /** The label shown, and the text the search matches. */
    text: string;
}

/** Props for {@link SearchableMultiSelect}. */
export interface SearchableMultiSelectProps {
    /** The control's accessible name. */
    ariaLabel: string;
    placeholder: string;
    options: readonly SearchableOption[];
    /** The selected option values. */
    selected: string[];
    onSelectedChange: (selected: string[]) => void;
    disabled?: boolean;
    /** The Fluent appearance of the box; `outline` by default. */
    appearance?: ComboboxProps['appearance'];
    /** Extra class for the box's root, for example to stretch it to its container's width. */
    className?: string;
}

/**
 * A multi-select dropdown the user can type into. Once the typed text has at least {@link SEARCH_MIN_LENGTH}
 * characters, only the options whose label starts with it (ignoring case) are listed. While the list is closed the
 * box shows the selected labels; opening it clears the box for a new search.
 */
export function SearchableMultiSelect({ ariaLabel, placeholder, options, selected, onSelectedChange, disabled, appearance, className }: SearchableMultiSelectProps) {
    const [query, setQuery] = useState('');
    const [open, setOpen] = useState(false);
    const shown = useMemo(() => {
        const term = query.trim().toLowerCase();
        return term.length < SEARCH_MIN_LENGTH ? options : options.filter((o) => o.text.toLowerCase().startsWith(term));
    }, [options, query]);
    const selectedText = selected.map((value) => options.find((o) => o.value === value)?.text ?? value).join(', ');

    return (
        <Combobox
            multiselect
            freeform
            aria-label={ariaLabel}
            appearance={appearance}
            className={className}
            placeholder={selected.length > 0 && open ? selectedText : placeholder}
            disabled={disabled}
            open={open}
            onOpenChange={(_, data) => {
                setOpen(data.open);
                setQuery('');
            }}
            value={open ? query : selectedText}
            onChange={(event) => {
                setQuery(event.target.value);
                setOpen(true);
            }}
            selectedOptions={selected}
            onOptionSelect={(_, data) => onSelectedChange(data.selectedOptions)}
        >
            {shown.map((o) => (
                <Option key={o.value} value={o.value} text={o.text}>
                    {o.text}
                </Option>
            ))}
            {shown.length === 0 && (
                <Option key="__none" value="__none" text="" disabled>
                    {`No matches for “${query.trim()}”`}
                </Option>
            )}
        </Combobox>
    );
}
