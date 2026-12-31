import {
  Body,
  Controller,
  HttpCode,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import type { Response } from 'express';
import type { z } from 'zod';
import { CompletionStream } from '../../../integrations/vapi/completion-stream.js';
import {
  vapiEventSchema,
  vapiLiveSchema,
  vapiSpeechSchema,
  type VapiTurn,
  vapiTurnSchema,
} from '../../../integrations/vapi/vapi-payloads.js';
import { Public } from '../../auth/decorators/actor.js';
import { VapiGuard } from '../guards/vapi.guard.js';
import { SpokenVoiceService } from '../services/spoken-voice.service.js';
import { CallsService } from '../services/calls.service.js';

/** All calls arrive from Vapi's few addresses, so a limit per address would stop real callers. */
@Public()
@SkipThrottle()
@UseGuards(VapiGuard)
@Controller('webhooks/vapi')
export class VapiController {
  constructor(
    private readonly calls: CallsService,
    private readonly voice: SpokenVoiceService,
  ) {}

  @HttpCode(200)
  @Post()
  async event(
    @Body({ schema: vapiEventSchema })
    { message }: z.output<typeof vapiEventSchema>,
  ) {
    return (await this.calls.event(message)) ?? {};
  }

  /** Vapi treats this as a language model and speaks whatever it streams. */
  @Post('llm/chat/completions')
  async answer(
    @Body({ schema: vapiTurnSchema }) turn: VapiTurn,
    @Res() response: Response,
  ) {
    const stream = new CompletionStream(response, turn.call.id);
    await this.calls.turn(turn, (text) => stream.say(text));
    stream.end();
  }

  /** Tells a live voice what to say next. */
  @HttpCode(200)
  @Post('live')
  async live(
    @Body({ schema: vapiLiveSchema })
    { message }: z.output<typeof vapiLiveSchema>,
  ) {
    const result = await this.calls.liveTurn(message);
    return {
      results: message.toolCallList.map(({ id }) => ({
        toolCallId: id,
        result: result || 'Nothing new to say. Go on listening.',
      })),
    };
  }

  /** Reads one piece of an answer aloud. An error makes Vapi use its backup voice. */
  @Post('voice')
  async speak(
    @Body({ schema: vapiSpeechSchema })
    { message }: z.output<typeof vapiSpeechSchema>,
    @Res() response: Response,
  ) {
    const hungUp = new AbortController();
    response.on('close', () => hungUp.abort());
    await this.voice.speak(message, hungUp.signal, () =>
      response.status(200).type('application/octet-stream'),
    );
  }
}
