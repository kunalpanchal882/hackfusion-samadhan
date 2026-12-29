const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

export const SESSION_COOKIE = 'samadhan_session';
/** Lets someone start a complaint before they verify a phone. */
export const GUEST_COOKIE = 'samadhan_guest';
export const CITIZEN_SESSION_MS = 14 * 24 * HOUR;
export const STAFF_SESSION_MS = 12 * HOUR;

export const OTP_TTL_MS = 5 * MINUTE;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_MS = 30_000;
export const OTP_WINDOW_MS = HOUR;
export const OTP_MAX_PER_WINDOW = 5;

export const PASSWORD_RESET_TTL_MS = 30 * MINUTE;
export const STAFF_INVITE_TTL_MS = 72 * HOUR;

/** Per client address and route. */
export const DEFAULT_THROTTLE = { ttl: MINUTE, limit: 300 };
export const AUTH_THROTTLE = { default: { ttl: MINUTE, limit: 20 } };
