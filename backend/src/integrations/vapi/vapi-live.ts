import {
  LIVE_TOOL,
  PHONE_LIVE_REASONER,
  phoneLivePrompt,
} from '../../constants/prompts/phone-live.js';
import {
  LIVE_PHONE_REASONER,
  LIVE_PHONE_VOICE,
} from '../../constants/phone-voices.js';

/**
 * One OpenAI model listens and speaks at the same time. Its only tool takes no input: our server
 * reads what the caller said from Vapi's own record, so the model cannot press a key for them.
 */
export const vapiLiveConversation = (options: {
  model: string;
  server: { url: string; headers: Record<string, string> };
}) => ({
  model: {
    provider: 'openai',
    model: options.model,
    speaker: { instructions: phoneLivePrompt() },
    reasoner: { ...LIVE_PHONE_REASONER, instructions: PHONE_LIVE_REASONER },
    tools: [
      {
        type: 'function',
        async: false,
        function: {
          ...LIVE_TOOL,
          parameters: { type: 'object', properties: {} },
        },
        server: { ...options.server, timeoutSeconds: 60 },
      },
    ],
  },
  voice: { provider: 'openai', voiceId: LIVE_PHONE_VOICE },
});
