import { Controller, HttpCode, Param, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AUTH_THROTTLE } from '../../../constants/auth.js';
import {
  type Actor,
  CurrentActor,
  Roles,
} from '../../auth/decorators/actor.js';
import { HandoffService } from '../services/handoff.service.js';

@Controller()
export class WhatsAppController {
  constructor(private readonly handoff: HandoffService) {}

  @Roles('CITIZEN')
  @Throttle(AUTH_THROTTLE)
  @HttpCode(204)
  @Post('conversations/:id/handoff/whatsapp')
  moveToWhatsApp(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.handoff.fromWeb(actor, id);
  }
}
