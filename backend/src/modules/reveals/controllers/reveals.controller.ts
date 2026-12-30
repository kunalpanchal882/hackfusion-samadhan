import { castRevealVoteSchema, requestRevealSchema } from '@hackfusion/shared';
import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import type { z } from 'zod';
import {
  type Actor,
  CurrentActor,
  Roles,
} from '../../auth/decorators/actor.js';
import { RevealRequestsService } from '../services/reveal-requests.service.js';
import { RevealVotesService } from '../services/reveal-votes.service.js';

@Controller()
export class RevealsController {
  constructor(
    private readonly requests: RevealRequestsService,
    private readonly votes: RevealVotesService,
  ) {}

  @Roles('OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER')
  @Get('grievances/:id/name-reveal')
  state(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.requests.state(actor, id);
  }

  @Roles('SUPERVISOR', 'SENIOR_OFFICER')
  @Post('grievances/:id/name-reveal')
  request(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: requestRevealSchema })
    { reason }: z.output<typeof requestRevealSchema>,
  ) {
    return this.requests.request(actor, id, reason);
  }

  /** A POST, because every look at the name is recorded. */
  @Roles('SENIOR_OFFICER')
  @HttpCode(200)
  @Post('grievances/:id/name-reveal/show')
  showName(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.requests.showName(actor, id);
  }

  @Roles('SUPERVISOR')
  @Get('name-reveals')
  listOpen(@CurrentActor() actor: Actor) {
    return this.votes.listOpen(actor);
  }

  @Roles('SUPERVISOR')
  @HttpCode(204)
  @Post('name-reveals/:id/votes')
  cast(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: castRevealVoteSchema })
    vote: z.output<typeof castRevealVoteSchema>,
  ) {
    return this.votes.cast(actor, id, vote);
  }
}
