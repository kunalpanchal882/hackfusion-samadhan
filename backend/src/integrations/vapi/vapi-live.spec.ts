import { describe, expect, it } from 'vitest';
import { vapiAssistant } from './vapi-assistant.js';

const assistant = (voice: 'live' | 'cartesia') =>
  vapiAssistant({
    webhookUrl: 'https://example.org/vapi',
    callToken: 'token-of-this-call',
    greeting: 'नमस्कार',
    voice,
    liveModel: 'gpt-live-1.2',
    backupVoice: 'mr-IN-AarohiNeural',
  });

describe('the live phone assistant', () => {
  it('lets one model listen and speak, and asks our server what to say', () => {
    const live = assistant('live');
    expect(live).toMatchObject({
      model: {
        provider: 'openai',
        model: 'gpt-live-1.2',
        tools: [
          {
            server: {
              url: 'https://example.org/vapi/live',
              headers: { 'x-samadhan-call': 'token-of-this-call' },
            },
          },
        ],
      },
      voice: { provider: 'openai' },
      artifactPlan: { recordingEnabled: false },
    });
    expect(live).not.toHaveProperty('transcriber');
  });

  it('gives the model no way to pass on keys or words itself', () => {
    const { model } = assistant('live');
    expect(model).toHaveProperty('tools.0.function.parameters.properties', {});
  });

  it('leaves the other voices as they were', () => {
    expect(assistant('cartesia')).toMatchObject({
      model: { provider: 'custom-llm' },
      transcriber: { provider: 'openai' },
      serverMessages: ['status-update'],
    });
  });
});
