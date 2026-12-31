import type { Language } from '@hackfusion/shared';

export interface SpeechRequest {
  text: string;
  language: Language;
  /** In Hz. */
  sampleRate: number;
  /** Ends the work when the caller interrupts. */
  signal: AbortSignal;
}

/** Turns text into speech for phone calls. */
export abstract class SpeechProvider {
  /** False without a key. Vapi then speaks with the backup voice. */
  abstract readonly available: boolean;
  /** Raw 16-bit mono audio in whole values, as it is made. Rejects before the first byte when nothing can be said. */
  abstract speak(request: SpeechRequest): Promise<AsyncIterable<Uint8Array>>;
}
