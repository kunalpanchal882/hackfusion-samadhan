import {
  PLAN_ANSWER_MS,
  URGENT_PLAN_ANSWER_MS,
} from '../../../constants/plans.js';
import { VERY_URGENT } from '../../../constants/cases.js';

/** Settled when every department with open work agrees. One objection is enough for a senior officer. */
export function planResult({
  departmentIds,
  answers,
  ended,
}: {
  departmentIds: string[];
  answers: { departmentId: string; agree: boolean }[];
  ended: boolean;
}): 'OPEN' | 'AGREED' | 'DISPUTED' {
  // With one department left there is no order to agree on.
  if (departmentIds.length < 2) return 'AGREED';
  const current = answers.filter(({ departmentId }) =>
    departmentIds.includes(departmentId),
  );
  if (current.some(({ agree }) => !agree)) return 'DISPUTED';
  if (current.length === departmentIds.length) return 'AGREED';
  return ended ? 'DISPUTED' : 'OPEN';
}

/** Another order never buys more time while the first one is still being discussed. */
export function answerBy(
  now: Date,
  priorities: string[],
  running: Date | null,
): Date {
  const time = priorities.includes(VERY_URGENT)
    ? URGENT_PLAN_ANSWER_MS
    : PLAN_ANSWER_MS;
  const fresh = new Date(now.getTime() + time);
  return running && running < fresh ? running : fresh;
}
