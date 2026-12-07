import { Caption1, Subtitle2 } from '@fluentui/react-components';
import { useChangeListStyles } from '../../styles';
import type { FieldChange } from '../../types';

/** Props for {@link ChangeList}. */
export interface ChangeListProps {
    /** The changed fields. */
    changes: readonly FieldChange[];
}

/** Shows each changed field with its value before and after, for the update confirmation (FR-53). */
export function ChangeList({ changes }: ChangeListProps) {
    const styles = useChangeListStyles();
    return (
        <div className={styles.root}>
            {changes.map((change) => (
                <div key={change.field} className={styles.change}>
                    <Subtitle2>{change.label}</Subtitle2>
                    <div className={styles.columns}>
                        <div>
                            <Caption1 className={styles.caption}>Before</Caption1>
                            <pre className={styles.before}>{change.before || '(empty)'}</pre>
                        </div>
                        <div>
                            <Caption1 className={styles.caption}>After</Caption1>
                            <pre className={styles.after}>{change.after || '(empty)'}</pre>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}
