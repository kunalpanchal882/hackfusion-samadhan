import { CARTESIA_VOICE } from '../../constants/phone-voices.js';

/** Cartesia and Azure are built into Vapi. For Sarvam, our own server makes the sound. */
export type PhoneVoiceSource = 'cartesia' | 'sarvam' | 'azure';

/** `live` replaces the whole chain of listening, answering and speaking. */
export type PhoneVoice = PhoneVoiceSource | 'live';

/** Who speaks in a call. Azure takes over when the chosen voice fails. */
export const vapiVoice = (options: {
  source: PhoneVoiceSource;
  /** An Azure voice. */
  backupVoice: string;
  /** Where Vapi gets the sound of our own voice. */
  server: { url: string; headers: Record<string, string> };
}) => {
  const azure = { provider: 'azure', voiceId: options.backupVoice };
  const shared = {
    // Complaints are read aloud, so Vapi must not keep the sound.
    cachingEnabled: false,
    // Vapi would write numbers out in English words.
    chunkPlan: { formatPlan: { enabled: false } },
    fallbackPlan: { voices: [azure] },
  };
  switch (options.source) {
    case 'cartesia':
      return { provider: 'cartesia', ...CARTESIA_VOICE, ...shared };
    case 'sarvam':
      return {
        provider: 'custom-voice',
        server: { ...options.server, timeoutSeconds: 20 },
        ...shared,
      };
    case 'azure':
      return azure;
  }
};
