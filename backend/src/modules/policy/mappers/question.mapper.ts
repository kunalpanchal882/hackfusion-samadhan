import type { IntakeQuestion } from '@hackfusion/shared';
import type { FieldRow } from '../domain/policy-types.js';

export function toQuestion(field: FieldRow): IntakeQuestion {
  const { fieldId, prompt, type, min, max, options } = field;
  return { fieldId, prompt, type, min, max, options };
}
