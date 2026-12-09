import { mergeClasses } from '@fluentui/react-components';
import type { SchemaEntity } from '../../types';
import { useSchemaTableListStyles } from '../../styles';

/** Props for {@link SchemaTableList}. */
export interface SchemaTableListProps {
    entities: readonly SchemaEntity[];
    selected: string | null;
    onSelect: (name: string) => void;
    /** A short line under each table's name, for example its column count. */
    describe: (entity: SchemaEntity) => string;
}

/** The schema's tables as a vertical list, to choose the table the Columns, Relationships and Import settings steps show. */
export function SchemaTableList({ entities, selected, onSelect, describe }: SchemaTableListProps) {
    const styles = useSchemaTableListStyles();
    return (
        <div className={styles.list} role="listbox" aria-label="Schema tables">
            {entities.map((entity) => (
                <button
                    key={entity.name}
                    type="button"
                    role="option"
                    aria-selected={entity.name === selected}
                    className={mergeClasses(styles.item, entity.name === selected && styles.selected)}
                    onClick={() => onSelect(entity.name)}
                >
                    {entity.displayName}
                    <span className={styles.meta}>
                        {entity.name} · {describe(entity)}
                    </span>
                </button>
            ))}
        </div>
    );
}
