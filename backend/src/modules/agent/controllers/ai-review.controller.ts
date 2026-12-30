import { Controller, Get, Param } from '@nestjs/common';
import {
  type Actor,
  CurrentActor,
  Roles,
} from '../../auth/decorators/actor.js';
import { AiReviewService } from '../services/ai-review.service.js';

@Controller()
export class AiReviewController {
  constructor(private readonly reviews: AiReviewService) {}

  @Roles('OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER', 'ADMIN')
  @Get('grievances/:id/ai-review')
  get(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.reviews.get(actor, id);
  }
}
