/** Tool rounds in one turn. The last one must be a written answer. */
export const INTAKE_MAX_STEPS = 8;
export const INTAKE_TIMEOUT_MS = 60_000;
/** Includes the tokens the model thinks with. */
export const INTAKE_MAX_OUTPUT_TOKENS = 6_000;
/** Older messages are left out. The saved draft keeps what matters from them. */
export const HISTORY_LIMIT = 30;

/** Longer than the longest turn. After this, an interrupted turn no longer blocks the next one. */
export const RUN_LEASE_MS = 90_000;

export const LIVE_MAX_DURATION_MS = 15 * 60_000;
/** The provider accepts 500 tokens per update. Hindi and Marathi use more tokens per character. */
export const LIVE_CONTEXT_MAX_CHARS = 700;
