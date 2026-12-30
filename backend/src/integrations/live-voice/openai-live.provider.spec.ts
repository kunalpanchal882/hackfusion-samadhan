import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseEnv } from '../../config/env.js';
import { OpenAiLiveProvider } from './openai-live.provider.js';

afterEach(() => vi.unstubAllGlobals());

describe('OpenAiLiveProvider', () => {
  it('asks for a built-in voice by name, not as a custom voice', async () => {
    const sent: string[] = [];
    vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
      sent.push(await new Response(init?.body).text());
      return new Response(null, { status: 400 });
    });
    const provider = new OpenAiLiveProvider(
      parseEnv({
        DATABASE_URL: 'postgres://test',
        AUTH_SECRET: 'x'.repeat(32),
        OPENAI_API_KEY: 'test-key',
        LIVE_VOICE: 'cedar',
      }),
    );
    await provider
      .createSession({ sdp: 'v=0', instructions: 'Hello', history: [] })
      .catch(() => undefined);

    expect(sent[0]).toContain('"voice":"cedar"');
  });
});
