import type { Language } from '@hackfusion/shared';

export const SPEECH_MODEL = 'bulbul:v4-flash';

/**
 * One person in every language, each time in a voice made for that language. The Hindi one also
 * reads English words, because callers and complaints mix both.
 */
export const PHONE_VOICES: Record<Language, { code: string; speaker: string }> =
  {
    MR: { code: 'mr-IN', speaker: 'ishita_mr_conversational' },
    HI: { code: 'hi-IN', speaker: 'ishita_enhi_customer' },
    EN: { code: 'en-IN', speaker: 'ishita_en_customer' },
  };

/** The first sound must come quickly, or the backup voice takes over. */
export const SPEECH_START_TIMEOUT_MS = 5_000;
/** English words in a row before a text without Devanagari counts as English. */
export const MIN_ENGLISH_WORDS = 4;
