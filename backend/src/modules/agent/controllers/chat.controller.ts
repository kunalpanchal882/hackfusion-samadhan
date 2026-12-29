import { type SendChatInput, sendChatSchema } from '@hackfusion/shared';
import { Body, Controller, Param, Post, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { AUTH_THROTTLE } from '../../../constants/auth.js';
import { AllowGuest } from '../../auth/decorators/actor.js';
import { CurrentViewer, type Viewer } from '../../cases/decorators/viewer.js';
import { ChatService } from '../services/chat.service.js';

@Controller()
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  /** Streams the reply in the AI SDK UI message format. */
  @AllowGuest()
  @Throttle(AUTH_THROTTLE)
  @Post('conversations/:id/chat')
  reply(
    @CurrentViewer() viewer: Viewer,
    @Param('id') id: string,
    @Body({ schema: sendChatSchema }) body: SendChatInput,
    @Res() response: Response,
  ): Promise<void> {
    return this.chat.reply(viewer, id, body, response);
  }
}
