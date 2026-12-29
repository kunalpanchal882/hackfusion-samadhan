import { type LiveSession, startLiveSchema } from '@hackfusion/shared';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { z } from 'zod';
import { AUTH_THROTTLE } from '../../../constants/auth.js';
import {
  type Actor,
  CurrentActor,
  Roles,
} from '../../auth/decorators/actor.js';
import { LiveSessionsService } from '../services/live-sessions.service.js';

@Controller()
export class LiveController {
  constructor(private readonly live: LiveSessionsService) {}

  /** The `api.session` endpoint of `experimental_useRealtime`. Exchanges SDP for a voice call. */
  @Roles('CITIZEN')
  @Throttle(AUTH_THROTTLE)
  @HttpCode(200)
  @Post('conversations/:id/live-session')
  start(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: startLiveSchema })
    { sdp }: z.output<typeof startLiveSchema>,
  ): Promise<LiveSession> {
    return this.live.start(actor, id, sdp);
  }
}
