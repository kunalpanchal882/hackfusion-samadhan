/** A longer wait than this needs a new summary, because rules and memory fade. */
export const REVIEW_TTL_MS = 24 * 3_600_000;
/** Messages one chat may send in the window before we stop answering for a while. */
export const CHAT_LIMIT = 30;
export const CHAT_LIMIT_WINDOW_MS = 5 * 60_000;
/** Submitted complaints listed for "STATUS". */
export const STATUS_LIST_SIZE = 5;
export const TRANSCRIBE_TIMEOUT_MS = 45_000;
/** A chat that stopped halfway through the check starts again after this. */
export const VERIFICATION_TTL_MS = 24 * 3_600_000;
/** After this, the words alone decide whether a first message is about danger. */
export const DANGER_CHECK_TIMEOUT_MS = 8_000;
/** SMS codes one chat may ask for before that. */
export const MAX_CODES_PER_CHAT = 4;
