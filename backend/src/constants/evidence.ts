/**
 * Different bits, out of 64, at which two photos count as copies. Measured on generated scenes:
 * all resized copies and light crops matched, 83% of crops to three quarters did, and none of
 * 1,770 unrelated pairs. Crops to about half are mostly missed, so a person still looks.
 */
export const COPY_DISTANCE = 10;
/** Before and after show the same place, so only a nearly identical picture is suspicious. */
export const UNCHANGED_DISTANCE = 3;
export const SAME_PLACE_METERS = 300;
/** Newest photos to compare with. */
export const COMPARE_WITH_LATEST = 3_000;
/** Phone clocks are not exact. */
export const CLOCK_TOLERANCE_MS = 10 * 60_000;
export const EVIDENCE_MODEL_TIMEOUT_MS = 60_000;
/** Enough detail to judge a repair, and cheap to send. */
export const MODEL_IMAGE_SIZE = 1024;
