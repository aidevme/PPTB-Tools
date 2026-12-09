import type { ReactNode } from 'react';
import { Body1 } from '@fluentui/react-components';
import { TableRegular } from '@fluentui/react-icons';
import { useSchemaStepStyles } from '../../styles';

/** Props for {@link SchemaEmptyState}. */
export interface SchemaEmptyStateProps {
    children: ReactNode;
    /** The icon; a table by default. */
    icon?: ReactNode;
}

/** A centered message for an empty list in a Create schema step. */
export function SchemaEmptyState({ children, icon }: SchemaEmptyStateProps) {
    const styles = useSchemaStepStyles();
    return (
        <div className={styles.empty}>
            <span className={styles.emptyIcon} aria-hidden="true">
                {icon ?? <TableRegular />}
            </span>
            <Body1>{children}</Body1>
        </div>
    );
}
