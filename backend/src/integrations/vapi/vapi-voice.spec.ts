import { describe, expect, it } from 'vitest';
import { vapiVoice } from './vapi-voice.js';

const options = {
  backupVoice: 'mr-IN-AarohiNeural',
  server: { url: 'https://example.org/voice', headers: { token: 'x' } },
};
const azure = { provider: 'azure', voiceId: 'mr-IN-AarohiNeural' };

describe('vapiVoice', () => {
  it('lets Vapi make the Cartesia sound itself, in Marathi', () => {
    const voice = vapiVoice({ ...options, source: 'cartesia' });
    expect(voice).toMatchObject({
      provider: 'cartesia',
      model: 'sonic-3.6',
      language: 'mr',
      cachingEnabled: false,
      fallbackPlan: { voices: [azure] },
    });
    expect(voice).not.toHaveProperty('server');
  });

  it('gets the Sarvam sound from our server', () => {
    expect(vapiVoice({ ...options, source: 'sarvam' })).toMatchObject({
      provider: 'custom-voice',
      server: options.server,
      cachingEnabled: false,
      fallbackPlan: { voices: [azure] },
    });
  });

  it('can speak with the Azure voice alone', () => {
    expect(vapiVoice({ ...options, source: 'azure' })).toEqual(azure);
  });
});
