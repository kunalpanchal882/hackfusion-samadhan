/** How long supervisors can vote. */
export const REVEAL_VOTE_MS = 48 * 3_600_000;
/** Supervisors who have not voted hear about it once more when this much time is left. */
export const REVEAL_REMINDER_MS = 24 * 3_600_000;
/** Fewer votes than this never reveal a name. */
export const MIN_REVEAL_VOTES = 3;
/** Marks votes that the demo panel filled in. */
export const DEMO_VOTE_REASON = 'Demo vote';
