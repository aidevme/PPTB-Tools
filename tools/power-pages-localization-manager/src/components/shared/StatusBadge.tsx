import { Badge, Tooltip } from '@fluentui/react-components';
import { CELL_STATUS_LABELS } from '../../core';
import { useStatusBadgeStyles } from '../../styles';
import type { CellStatus } from '../../types';

/** Props for {@link StatusBadge}. */
export interface StatusBadgeProps {
    /** The cell status. */
    status: CellStatus;
}

const DESCRIPTIONS: Record<CellStatus, string> = {
    translated: 'An active version exists for this language.',
    inactive: 'Only an inactive version exists for this language.',
    fallback: 'No version for this language; the "All languages" version is used.',
    missing: 'No version covers this language.',
    none: 'No language-neutral version.',
};

/** Shows the status of one language cell as a badge with a one-line text label (not colour alone) and a tooltip. */
export function StatusBadge({ status }: StatusBadgeProps) {
    const styles = useStatusBadgeStyles();
    if (status === 'none') return <span aria-label={DESCRIPTIONS.none}>–</span>;
    const color = status === 'translated' ? 'success' : status === 'missing' ? 'danger' : status === 'inactive' ? 'subtle' : 'informative';
    return (
        <Tooltip content={DESCRIPTIONS[status]} relationship="description">
            <Badge className={styles.badge} appearance={status === 'missing' ? 'filled' : 'tint'} color={color} size="medium">
                {CELL_STATUS_LABELS[status]}
            </Badge>
        </Tooltip>
    );
}
