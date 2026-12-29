const MINUTE = 60_000;

/** Wait before each new attempt. After the last one the delivery fails for good. */
export const RETRY_AFTER_MS = [
  MINUTE / 2,
  2 * MINUTE,
  10 * MINUTE,
  60 * MINUTE,
];
/** Longer than the slowest batch, so two workers never send the same message. */
export const DELIVERY_LEASE_MS = 3 * MINUTE;
export const DELIVERY_BATCH = 5;
export const DISPATCH_BATCH = 50;
export const DISPATCH_INTERVAL_MS = 2_000;

export const STREAM_HEARTBEAT_MS = 25_000;
export const EMAIL_CONFIRMATION_TTL_MS = 24 * 60 * MINUTE;
