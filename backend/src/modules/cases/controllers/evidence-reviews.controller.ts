import { decideEvidenceSchema } from '@hackfusion/shared';
import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import type { z } from 'zod';
import {
  type Actor,
  CurrentActor,
  Roles,
} from '../../auth/decorators/actor.js';
import { EvidenceReviewsService } from '../services/evidence-reviews.service.js';

@Controller()
export class EvidenceReviewsController {
  constructor(private readonly reviews: EvidenceReviewsService) {}

  @Roles('OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER', 'ADMIN')
  @Get('grievances/:id/evidence-reviews')
  list(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.reviews.list(actor, id);
  }

  @Roles('SUPERVISOR', 'SENIOR_OFFICER')
  @HttpCode(200)
  @Post('evidence-reviews/:id/decide')
  decide(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: decideEvidenceSchema })
    body: z.output<typeof decideEvidenceSchema>,
  ) {
    return this.reviews.decide(actor, id, body);
  }
}
