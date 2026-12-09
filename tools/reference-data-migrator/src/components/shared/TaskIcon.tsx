import { ArrowExportLtrRegular, ArrowImportRegular, TableRegular } from '@fluentui/react-icons';
import type { TaskId } from '../../types';

/** Props for {@link TaskIcon}. */
export interface TaskIconProps {
    task: TaskId;
}

/** The icon of a task, the same on its start page card and its task page: a table, an export arrow or an import arrow. */
export function TaskIcon({ task }: TaskIconProps) {
    switch (task) {
        case 'createSchema':
            return <TableRegular />;
        case 'exportData':
            return <ArrowExportLtrRegular />;
        case 'importData':
            return <ArrowImportRegular />;
    }
}
