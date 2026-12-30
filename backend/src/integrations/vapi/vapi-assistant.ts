import {
  CALL_TOKEN_HEADER,
  KEYPAD_PAUSE_SECONDS,
  MAX_CALL_SECONDS,
} from '../../constants/phone.js';

/**
 * Settings for one call. Vapi only listens and speaks: every answer comes from our own server, so
 * a call uses the same assistant as the website. Vapi keeps no recording, transcript or log,
 * because callers type sign-in codes.
 */
export const vapiAssistant = (options: {
  webhookUrl: string;
  callToken: string;
  greeting: string;
  /** Our own server makes the speech. Otherwise the Azure voice does. */
  ownVoice: boolean;
  /** An Azure voice. */
  backupVoice: string;
}) => {
  const headers = { [CALL_TOKEN_HEADER]: options.callToken };
  const azure = { provider: 'azure', voiceId: options.backupVoice };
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
    voice: options.ownVoice
      ? {
          provider: 'custom-voice',
          server: {
            url: `${options.webhookUrl}/voice`,
            headers,
            timeoutSeconds: 20,
          },
          // Complaints are read aloud, so Vapi must not keep the sound.
          cachingEnabled: false,
          // Vapi would write numbers out in English words.
          chunkPlan: { formatPlan: { enabled: false } },
          fallbackPlan: { voices: [azure] },
        }
      : azure,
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
