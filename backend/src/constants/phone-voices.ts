import type { Language } from '@hackfusion/shared';

export const SPEECH_MODEL = 'bulbul:v4-flash';

/**
 * Sarvam: one person in every language, each time in a voice made for that language. The Hindi one also
 * reads English words, because callers and complaints mix both.
 */
export const PHONE_VOICES: Record<Language, { code: string; speaker: string }> =
  {
    MR: { code: 'mr-IN', speaker: 'ishita_mr_conversational' },
    HI: { code: 'hi-IN', speaker: 'ishita_enhi_customer' },
    EN: { code: 'en-IN', speaker: 'ishita_en_customer' },
  };

/**
 * Sayali, made for Marathi customer support. One voice reads the whole call, because Vapi sets it
 * when the call starts. Other voices: https://cartesia.ai/voices/library?language=mr
 */
export const CARTESIA_VOICE = {
  voiceId: 'fc0401bc-6eb0-4468-946c-fea5594522b4',
  model: 'sonic-3.6',
  language: 'mr',
};

/** A Hindi voice, the nearest to Marathi that GPT Live has. */
export const LIVE_PHONE_VOICE = 'nira';

/** It only passes our answer on, so it must be quick rather than clever. */
export const LIVE_PHONE_REASONER = {
  provider: 'openai',
  model: 'gpt-6-luna',
  reasoningEffort: 'none',
};

/** The first sound must come quickly, or the backup voice takes over. */
export const SPEECH_START_TIMEOUT_MS = 5_000;
/** English words in a row before a text without Devanagari counts as English. */
export const MIN_ENGLISH_WORDS = 4;
