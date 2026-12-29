import { indiaDate } from '../policy/domain/policy-rules.js';

/** Null when no deadline is running. */
export function dueState(deadline: Date | null, now: Date) {
  const overdue = deadline !== null && deadline < now;
  return {
    overdue,
    dueToday:
      deadline !== null && !overdue && indiaDate(deadline) === indiaDate(now),
  };
}
