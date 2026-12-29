import { matchPairSchema } from '@hackfusion/shared';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
} from '@nestjs/common';
import type { z } from 'zod';
import {
  type Actor,
  CurrentActor,
  Roles,
} from '../../auth/decorators/actor.js';
import { IncidentsService } from '../services/incidents.service.js';

type Pair = z.output<typeof matchPairSchema>;

@Roles('OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER')
@Controller()
export class IncidentsController {
  constructor(private readonly incidents: IncidentsService) {}

  @Get('duplicate-matches')
  listMatches(@CurrentActor() actor: Actor) {
    return this.incidents.listMatches(actor);
  }

  @HttpCode(200)
  @Post('duplicate-matches/confirm')
  confirm(
    @CurrentActor() actor: Actor,
    @Body({ schema: matchPairSchema }) pair: Pair,
  ) {
    return this.incidents.confirm(actor, pair);
  }

  @HttpCode(204)
  @Post('duplicate-matches/dismiss')
  dismiss(
    @CurrentActor() actor: Actor,
    @Body({ schema: matchPairSchema }) pair: Pair,
  ) {
    return this.incidents.dismiss(actor, pair);
  }

  @Get('incidents')
  list(@CurrentActor() actor: Actor) {
    return this.incidents.list(actor);
  }

  @Get('incidents/:id')
  get(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.incidents.get(actor, id);
  }

  @HttpCode(204)
  @Delete('incidents/:id/reports/:grievanceId')
  remove(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Param('grievanceId') grievanceId: string,
  ) {
    return this.incidents.remove(actor, id, grievanceId);
  }
}
