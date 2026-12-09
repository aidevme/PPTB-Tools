import { SCHEMA_STEPS, type SchemaStep } from '../../hooks';
import { StepIndicator } from '../shared/StepIndicator';

/** The label of each Create schema step. */
export const SCHEMA_STEP_LABELS: Record<SchemaStep, string> = {
    start: 'Start',
    tables: 'Tables',
    columns: 'Columns',
    relationships: 'Relationships',
    settings: 'Import settings',
    validate: 'Validate & save',
};

/** Props for {@link SchemaStepper}. */
export interface SchemaStepperProps {
    step: SchemaStep;
    /** False until a schema was started or loaded: only the Start step can be opened. */
    started: boolean;
    onSelect: (step: SchemaStep) => void;
}

/** The Create schema step indicator; any step can be opened once a schema was started. */
export function SchemaStepper({ step, started, onSelect }: SchemaStepperProps) {
    return (
        <StepIndicator
            steps={SCHEMA_STEPS}
            labels={SCHEMA_STEP_LABELS}
            step={step}
            isEnabled={(item) => started || item === 'start'}
            onSelect={onSelect}
            ariaLabel="Create schema steps"
        />
    );
}
