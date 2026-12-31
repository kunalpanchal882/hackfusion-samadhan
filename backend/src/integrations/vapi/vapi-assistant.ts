import {
  CALL_TOKEN_HEADER,
  KEYPAD_PAUSE_SECONDS,
  MAX_CALL_SECONDS,
} from '../../constants/phone.js';
import { vapiLiveConversation } from './vapi-live.js';
import {
  type PhoneVoice,
  type PhoneVoiceSource,
  vapiVoice,
} from './vapi-voice.js';

/**
 * Settings for one call. Vapi only listens and speaks: every answer comes from our own server, so
 * a call uses the same assistant as the website. Vapi keeps no recording, transcript or log,
 * because callers type sign-in codes.
 */
export const vapiAssistant = (options: {
  webhookUrl: string;
  callToken: string;
  greeting: string;
  voice: PhoneVoice;
  /** The model for `live`. */
  liveModel: string;
  /** An Azure voice. */
  backupVoice: string;
}) => {
  const headers = { [CALL_TOKEN_HEADER]: options.callToken };
  return {
    name: 'Samadhan helpline',
    firstMessage: options.greeting,
    ...(options.voice === 'live'
      ? vapiLiveConversation({
          model: options.liveModel,
          server: { url: `${options.webhookUrl}/live`, headers },
        })
      : turnByTurn({ ...options, source: options.voice, headers })),
    keypadInputPlan: {
      enabled: true,
      timeoutSeconds: KEYPAD_PAUSE_SECONDS,
      delimiters: ['#'],
    },
    server: { url: options.webhookUrl, headers },
    serverMessages: [
      'status-update',
      ...(options.voice === 'live' ? ['tool-calls'] : []),
    ],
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

/** Listening, answering and speaking one after the other. Our server is the language model. */
const turnByTurn = (options: {
  webhookUrl: string;
  headers: Record<string, string>;
  source: PhoneVoiceSource;
  backupVoice: string;
}) => ({
  model: {
    provider: 'custom-llm',
    // Vapi adds /chat/completions.
    url: `${options.webhookUrl}/llm`,
    model: 'samadhan-intake',
    headers: options.headers,
    timeoutSeconds: 60,
  },
  voice: vapiVoice({
    source: options.source,
    backupVoice: options.backupVoice,
    server: { url: `${options.webhookUrl}/voice`, headers: options.headers },
  }),
  transcriber: {
    provider: 'openai',
    model: 'gpt-4o-transcribe',
    prompt:
      'A call to a civic complaint helpline in Nanded, Maharashtra. The caller speaks Marathi, Hindi or English, or mixes them.',
  },
});
