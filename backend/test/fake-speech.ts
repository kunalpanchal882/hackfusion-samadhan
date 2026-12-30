import type {
  SpeechProvider,
  SpeechRequest,
} from '../src/integrations/speech/speech.provider.js';

/** Stands in for Sarvam. The "sound" is the language it was asked for. */
export class FakeSpeech implements SpeechProvider {
  available = true;
  failing = false;

  speak({ language }: SpeechRequest): Promise<AsyncIterable<Uint8Array>> {
    if (this.failing) return Promise.reject(new Error('provider down'));
    return Promise.resolve(new Response(`[${language}]`).body!);
  }
}
