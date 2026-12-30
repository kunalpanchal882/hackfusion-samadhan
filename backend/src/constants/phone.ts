export const CALL_TOKEN_HEADER = 'x-samadhan-call';
/** Keys count as one entry when nothing is pressed for this long, or after #. */
export const KEYPAD_PAUSE_SECONDS = 3;
export const MAX_CALL_SECONDS = 15 * 60;
/** After this silence the caller hears that we are working. */
export const FILLER_AFTER_MS = 1_500;
export const OTP_LENGTH = 6;
export const MOBILE_LENGTH = 10;
/** Wrong codes in one call before we stop asking. */
export const MAX_CODE_FAILURES = 3;
/** Longer key entries are never passed on as an answer: they may be a code. */
export const MAX_ANSWER_KEYS = 4;
