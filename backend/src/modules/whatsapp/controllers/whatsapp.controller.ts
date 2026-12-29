import { continueLinkSchema } from '@hackfusion/shared';
import {
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  Res,
} from '@nestjs/common';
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
import { CurrentViewer, type Viewer } from '../../cases/decorators/viewer.js';
import { ContinueLinksService } from '../services/continue-links.service.js';
import { HandoffService } from '../services/handoff.service.js';

@Controller()
export class WhatsAppController {
  constructor(
    private readonly links: ContinueLinksService,
    private readonly handoff: HandoffService,
    private readonly sessions: SessionsService,
  ) {}

  /** Opens a conversation from a private link. The citizen then verifies their phone there. */
  @AllowGuest()
  @Throttle(AUTH_THROTTLE)
  @Get('whatsapp/continue')
  async continueOnWeb(
    @CurrentViewer() viewer: Viewer,
    @Query({ schema: continueLinkSchema })
    { token }: z.output<typeof continueLinkSchema>,
    @Res() response: Response,
  ) {
    const { asGuest, location } = await this.links.open(viewer, token);
    if (asGuest) this.sessions.setGuestCookie(response, token);
    response.set('Referrer-Policy', 'no-referrer').redirect(303, location);
  }

  @Roles('CITIZEN')
  @Throttle(AUTH_THROTTLE)
  @HttpCode(204)
  @Post('conversations/:id/handoff/whatsapp')
  moveToWhatsApp(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.handoff.fromWeb(actor, id);
  }
}
