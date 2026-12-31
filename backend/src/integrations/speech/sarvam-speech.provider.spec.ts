import { text } from 'node:stream/consumers';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseEnv } from '../../config/env.js';
import { SarvamSpeechProvider } from './sarvam-speech.provider.js';

const provider = new SarvamSpeechProvider(
  parseEnv({
    DATABASE_URL: 'postgres://test',
    AUTH_SECRET: 'x'.repeat(32),
    SARVAM_API_KEY: 'test-key',
  }),
);
const request = {
  text: 'पाणी आले नाही.',
  language: 'MR' as const,
  sampleRate: 24_000,
  signal: new AbortController().signal,
};

afterEach(() => vi.unstubAllGlobals());

describe('SarvamSpeechProvider', () => {
  it('asks for a Marathi voice and raw audio in whole values', async () => {
    const fetched = vi.fn().mockResolvedValue(new Response('sounds!'));
    vi.stubGlobal('fetch', fetched);
    const audio = await provider.speak(request);

    // Two bytes make one value, so the seventh byte is left out.
    expect(await text(audio)).toBe('sounds');
    const [, init] = fetched.mock.calls[0] as [string, { body: string }];
    expect(JSON.parse(init.body)).toMatchObject({
      text: request.text,
      language_code: 'mr-IN',
      speaker: 'ishita_mr_conversational',
      output_audio_codec: 'linear16',
      speech_sample_rate: 24_000,
    });
  });

  it('fails without repeating the text', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(request.text, { status: 402 })),
    );
    await expect(provider.speak(request)).rejects.toThrow(
      'Sarvam refused the text (HTTP 402)',
    );
  });
});
