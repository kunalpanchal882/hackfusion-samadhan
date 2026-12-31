import type { StaysOpenReason } from '@hackfusion/shared';
import type { Actor } from '../../auth/decorators/actor.js';

interface Report {
  status: string;
  sensitive: boolean;
  identityHiding: boolean;
  departmentId: string | null;
  assigneeId: string | null;
}

/** Why this person cannot report the fix of an open case together with its group. */
export function blockerOf(
  actor: Actor,
  item: Report,
): Extract<StaysOpenReason, 'PROTECTED' | 'REVIEW' | 'NOT_YOURS'> | null {
  // A case can become protected after it was linked. It gets its own answer.
  if (item.sensitive || item.identityHiding) return 'PROTECTED';
  if (!leads(actor, item)) return 'NOT_YOURS';
  return item.status === 'HUMAN_REVIEW' ? 'REVIEW' : null;
}

function leads(actor: Actor, item: Report): boolean {
  if (actor.role === 'SENIOR_OFFICER') return true;
  if (item.departmentId !== actor.departmentId) return false;
  return (
    actor.role !== 'OFFICER' ||
    !item.assigneeId ||
    item.assigneeId === actor.userId
  );
}
