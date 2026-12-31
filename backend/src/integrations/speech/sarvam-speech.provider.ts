import { Inject, Injectable } from '@nestjs/common';
import { ENV } from '../../config/config.module.js';
import type { Env } from '../../config/env.js';
import {
  PHONE_VOICES,
  SPEECH_MODEL,
  SPEECH_START_TIMEOUT_MS,
} from '../../constants/phone-voices.js';
import { type SpeechRequest, SpeechProvider } from './speech.provider.js';
import { wholeSamples } from './whole-samples.js';

/** Sarvam's voices are made for Indian languages. */
@Injectable()
export class SarvamSpeechProvider extends SpeechProvider {
  readonly available: boolean;

  constructor(@Inject(ENV) private readonly env: Env) {
    super();
    this.available = Boolean(env.SARVAM_API_KEY);
  }

  async speak({ text, language, sampleRate, signal }: SpeechRequest) {
    const { code, speaker } = PHONE_VOICES[language];
    // Limits only the wait for the first sound. A long text may take longer to read.
    const slow = new AbortController();
    const timer = setTimeout(() => slow.abort(), SPEECH_START_TIMEOUT_MS);
    try {
      const response = await fetch(
        'https://api.sarvam.ai/text-to-speech/stream',
        {
          method: 'POST',
          headers: {
            'api-subscription-key': this.env.SARVAM_API_KEY!,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            text,
            language_code: code,
            model: SPEECH_MODEL,
            speaker,
            output_audio_codec: 'linear16',
            speech_sample_rate: sampleRate,
          }),
          signal: AbortSignal.any([signal, slow.signal]),
        },
      );
      if (!response.ok || !response.body) {
        // The error text can repeat what was to be said.
        throw new Error(`Sarvam refused the text (HTTP ${response.status})`);
      }
      return wholeSamples(response.body);
    } finally {
      clearTimeout(timer);
    }
  }
}
