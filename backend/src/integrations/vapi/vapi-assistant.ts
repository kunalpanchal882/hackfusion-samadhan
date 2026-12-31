import {
  CALL_TOKEN_HEADER,
  KEYPAD_PAUSE_SECONDS,
  MAX_CALL_SECONDS,
} from '../../constants/phone.js';
import { type PhoneVoiceSource, vapiVoice } from './vapi-voice.js';

/**
 * Settings for one call. Vapi only listens and speaks: every answer comes from our own server, so
 * a call uses the same assistant as the website. Vapi keeps no recording, transcript or log,
 * because callers type sign-in codes.
 */
export const vapiAssistant = (options: {
  webhookUrl: string;
  callToken: string;
  greeting: string;
  voice: PhoneVoiceSource;
  /** An Azure voice. */
  backupVoice: string;
}) => {
  const headers = { [CALL_TOKEN_HEADER]: options.callToken };
  return {
    name: 'Samadhan helpline',
    firstMessage: options.greeting,
    model: {
      provider: 'custom-llm',
      // Vapi adds /chat/completions.
      url: `${options.webhookUrl}/llm`,
      model: 'samadhan-intake',
      headers,
      timeoutSeconds: 60,
    },
    voice: vapiVoice({
      source: options.voice,
      backupVoice: options.backupVoice,
      server: { url: `${options.webhookUrl}/voice`, headers },
    }),
    transcriber: {
      provider: 'openai',
      model: 'gpt-4o-transcribe',
      prompt:
        'A call to a civic complaint helpline in Nanded, Maharashtra. The caller speaks Marathi, Hindi or English, or mixes them.',
    },
    keypadInputPlan: {
      enabled: true,
      timeoutSeconds: KEYPAD_PAUSE_SECONDS,
      delimiters: ['#'],
    },
    server: { url: options.webhookUrl, headers },
    serverMessages: ['status-update'],
    backgroundSound: 'off',
    maxDurationSeconds: MAX_CALL_SECONDS,
    artifactPlan: {
      recordingEnabled: false,
      loggingEnabled: false,
      pcapEnabled: false,
      transcriptPlan: { enabled: false },
    },
    monitorPlan: { listenEnabled: false, controlEnabled: false },
  };
};
