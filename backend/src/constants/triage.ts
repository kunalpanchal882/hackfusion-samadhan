/** Past cases shown to the model and to staff. */
export const PRECEDENTS = 5;
/** Below this similarity, a past case says nothing useful about a new one. */
export const MIN_PRECEDENT_SIMILARITY = 0.7;
/** An automatic answer needs at least this many settled, similar cases. */
export const MIN_SETTLED_PRECEDENTS = 3;

export const DUPLICATE_WINDOW_DAYS = 14;
export const DUPLICATE_WEIGHTS = { meaning: 0.6, place: 0.25, time: 0.15 };
/** For two complaint texts, when no model could name the problem. */
export const MIN_DUPLICATE_MEANING = 0.75;
/**
 * For two problems named in English. In a trial with 60 reports in English, Hindi, Marathi and
 * Hinglish, this found all 43 pairs of the same problem and suggested 4 of 827 other pairs. Those
 * were two different complaints about one ration shop.
 */
export const MIN_SAME_PROBLEM = 0.85;
/** Reports of the taluka that are scored, best first. Most are about another place. */
export const DUPLICATE_CANDIDATES = 50;
export const MIN_DUPLICATE_SCORE = 0.75;

/** Fewer past cases than this give no forecast. */
export const MIN_FORECAST_CASES = 5;
/** Most sample cases ran late, so a lower limit would warn about nearly everything. */
export const AT_RISK_PROBABILITY = 0.75;

export const TRIAGE_INTERVAL_MS = 2_000;
export const TRIAGE_LEASE_MS = 2 * 60_000;
export const TRIAGE_RETRY_AFTER_MS = [10_000, 60_000, 5 * 60_000];
export const TRIAGE_MODEL_TIMEOUT_MS = 45_000;
