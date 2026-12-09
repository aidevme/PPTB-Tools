import { Tooltip } from '@fluentui/react-components';
import { FileTypeIcon } from '@fluentui/react-icons-file-type';
import type { FileTypeIconSize } from '@fluentui/react-icons-file-type';
import { typeLabel } from '../../core';
import { useSnippetTypeIconStyles } from '../../styles';
import type { SnippetType } from '../../types';

/** Props for {@link SnippetTypeIcon}. */
export interface SnippetTypeIconProps {
    /** The snippet type. */
    type: SnippetType;
    /** Icon size in pixels; one of the sizes the file type icons are published in. Defaults to 20. */
    size?: FileTypeIconSize;
    /** Shows the type name ("Text" or "HTML") next to the icon, in place of the tooltip. Defaults to false. */
    showLabel?: boolean;
}

/**
 * Shows a content snippet's type as a Fluent file type icon (a text file for Text, an HTML file for HTML). Icon only,
 * it has a Fluent UI tooltip naming the type and the type name as the image's alternative text; with `showLabel`, the
 * type name is shown next to the icon instead (and the icon is decorative). The icon images are loaded from the
 * Microsoft Fluent CDN (`res.cdn.office.net`), declared in the tool's `cspExceptions`.
 */
export function SnippetTypeIcon({ type, size = 20, showLabel = false }: SnippetTypeIconProps) {
    const styles = useSnippetTypeIconStyles();
    const label = typeLabel(type);
    const extension = type === 'html' ? 'html' : 'txt';
    if (showLabel) {
        return (
            <span className={styles.withLabel}>
                <FileTypeIcon extension={extension} size={size} alt="" />
                <span>{label}</span>
            </span>
        );
    }
    return (
        <Tooltip content={label} relationship="description" withArrow>
            <span className={styles.root}>
                <FileTypeIcon extension={extension} size={size} alt={label} />
            </span>
        </Tooltip>
    );
}
