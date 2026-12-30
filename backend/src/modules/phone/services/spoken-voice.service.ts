import type { Writable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { BadGatewayException, Injectable, Logger } from '@nestjs/common';
import { GREETING_PARTS } from '../../../constants/phone-messages.js';
import { SpeechProvider } from '../../../integrations/speech/speech.provider.js';
import type { VapiSpeech } from '../../../integrations/vapi/vapi-payloads.js';
import { passagesOf } from '../domain/spoken-language.js';
import { CallRecordsService } from './call-records.service.js';

/** Reads our answers aloud, each in a voice of its own language. */
@Injectable()
export class SpokenVoiceService {
  private readonly logger = new Logger(SpokenVoiceService.name);

  constructor(
    private readonly records: CallRecordsService,
    private readonly speech: SpeechProvider,
  ) {}

  /** Rejects before `open` when nothing can be said, so that Vapi uses its backup voice. */
  async speak(
    { call, text, sampleRate }: VapiSpeech,
    signal: AbortSignal,
    open: () => Writable,
  ): Promise<void> {
    const language = await this.records.languageOf(call.id);
    const passages = passagesOf(text, language, GREETING_PARTS);
    let sounds: AsyncIterable<Uint8Array>[];
    try {
      sounds = await Promise.all(
        passages.map((passage) =>
          this.speech.speak({ ...passage, sampleRate, signal }),
        ),
      );
    } catch (error) {
      if (!signal.aborted) {
        const reason = error instanceof Error ? error.message : 'UnknownError';
        this.logger.warn(`The backup voice speaks: ${reason}`);
      }
      throw new BadGatewayException('No speech available');
    }
    const output = open();
    try {
      for (const sound of sounds) {
        await pipeline(sound, output, { end: false, signal });
      }
      output.end();
    } catch {
      // Too late for an error answer. The caller interrupted, or the sound broke off.
      if (!signal.aborted) this.logger.warn('The speech broke off');
      output.destroy();
    }
  }
}
