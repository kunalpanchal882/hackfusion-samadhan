import { demoVotesSchema } from '@hackfusion/shared';
import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import type { z } from 'zod';
import {
  type Actor,
  CurrentActor,
  Roles,
} from '../../auth/decorators/actor.js';
import { RevealDemoService } from '../services/reveal-demo.service.js';

/** For the hidden demo panel. Every route is refused unless DEMO_CLOCK=true. */
@Roles('SUPERVISOR', 'SENIOR_OFFICER', 'ADMIN')
@Controller('demo/name-reveals')
export class RevealDemoController {
  constructor(private readonly demo: RevealDemoService) {}

  @Get()
  listOpen() {
    return this.demo.listOpen();
  }

  @HttpCode(200)
  @Post(':id/votes')
  castAll(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: demoVotesSchema })
    { approvePercent }: z.output<typeof demoVotesSchema>,
  ) {
    return this.demo.castAll(actor, id, approvePercent);
  }
}
