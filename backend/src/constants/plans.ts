/** How long the departments have to agree on the order of work before a senior officer decides. */
export const PLAN_ANSWER_MS = 24 * 3_600_000;
/** When one of the tasks is very urgent. */
export const URGENT_PLAN_ANSWER_MS = 30 * 60_000;
/** Shown to senior officers as the reason why the case needs them. */
export const PLAN_DISPUTE_REASON =
  'The departments did not agree on the order of work';
/** The newest messages of a discussion that a page shows. */
export const CASE_MESSAGES_SHOWN = 100;
