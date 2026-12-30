const HOUR = 3_600_000;

/** Reminders go out this long after a reply was requested. Silence never closes a case. */
export const REMINDER_AFTER_MS = [24 * HOUR, 72 * HOUR, 168 * HOUR];
/** Cases that a person must look at when the citizen misses the first reminder. */
export const URGENT_PRIORITIES = ['HIGH', 'CRITICAL'];

/**
 * Danger to people, such as harassment, child safety or exposed wires. These may skip the required
 * questions, and staff collect the details afterwards.
 */
export const VERY_URGENT = 'CRITICAL';
/** Staff hear about a very urgent draft that nobody touched for this long. */
export const URGENT_DRAFT_AFTER_MS = 2 * 60_000;
/** Very urgent complaints one unchecked number may send in a day. More need the code. */
export const MAX_UNVERIFIED_PER_DAY = 3;
export const URGENT_DRAFT_REASON = 'A very urgent draft was not sent';

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
export const MAX_FILES_PER_CASE = 30;
/** Detected from file content, not from the name or header the client sends. */
export const ALLOWED_UPLOADS = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'application/pdf',
  'audio/ogg',
  'audio/ogg; codecs=opus',
  'audio/mpeg',
  'audio/x-m4a',
  'audio/wav',
  'audio/aac',
  'video/mp4',
  // iPhones and older Android phones.
  'video/quicktime',
  'video/3gpp',
  'video/webm',
]);

export const SILENT_REASON = 'The citizen has not replied on an urgent case';
