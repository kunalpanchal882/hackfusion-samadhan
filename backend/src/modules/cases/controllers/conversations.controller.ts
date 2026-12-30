import { addMessageSchema, createConversationSchema } from '@hackfusion/shared';
import { Body, Controller, Get, Param, Post, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import type { z } from 'zod';
import { AUTH_THROTTLE } from '../../../constants/auth.js';
import {
  type Actor,
  AllowGuest,
  CurrentActor,
  Roles,
} from '../../auth/decorators/actor.js';
import { SessionsService } from '../../auth/services/sessions.service.js';
import { CurrentViewer, type Viewer } from '../decorators/viewer.js';
import { ConversationsService } from '../services/conversations.service.js';

@Controller()
export class ConversationsController {
  constructor(
    private readonly conversations: ConversationsService,
    private readonly sessions: SessionsService,
  ) {}

  @AllowGuest()
  @Throttle(AUTH_THROTTLE)
  @Post('conversations')
  async startConversation(
    @CurrentViewer() viewer: Viewer,
    @Body({ schema: createConversationSchema })
    { language, id }: z.output<typeof createConversationSchema>,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { conversation, guestToken } = await this.conversations.start(
      viewer,
      language,
      { id },
    );
    if (guestToken) this.sessions.setGuestCookie(response, guestToken);
    return conversation;
  }

  @Roles('CITIZEN')
  @Get('conversations')
  listConversations(@CurrentActor() actor: Actor) {
    return this.conversations.list(actor.userId);
  }

  @AllowGuest()
  @Get('conversations/:id/messages')
  messages(@CurrentViewer() viewer: Viewer, @Param('id') id: string) {
    return this.conversations.messages(viewer, id);
  }

  @AllowGuest()
  @Post('conversations/:id/messages')
  addMessage(
    @CurrentViewer() viewer: Viewer,
    @Param('id') id: string,
    @Body({ schema: addMessageSchema }) body: z.output<typeof addMessageSchema>,
  ) {
    return this.conversations.addMessage(viewer, id, body);
  }
}
