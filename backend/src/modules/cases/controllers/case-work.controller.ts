import {
  publicUpdateSchema,
  resolveCaseSchema,
  reviewCaseSchema,
} from '@hackfusion/shared';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import type { z } from 'zod';
import {
  type Actor,
  CurrentActor,
  Roles,
} from '../../auth/decorators/actor.js';
import { CaseReviewService } from '../services/case-review.service.js';
import { ResolutionsService } from '../services/resolutions.service.js';

@Controller()
export class CaseWorkController {
  constructor(
    private readonly reviews: CaseReviewService,
    private readonly resolutions: ResolutionsService,
  ) {}

  @Roles('OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER')
  @HttpCode(200)
  @Post('grievances/:id/review')
  review(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: reviewCaseSchema }) body: z.output<typeof reviewCaseSchema>,
  ) {
    return this.reviews.review(actor, id, body);
  }

  @Roles('OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER')
  @HttpCode(200)
  @Post('grievances/:id/updates')
  publishUpdate(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: publicUpdateSchema })
    { update }: z.output<typeof publicUpdateSchema>,
  ) {
    return this.reviews.publishUpdate(actor, id, update);
  }

  @Roles('OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER')
  @HttpCode(200)
  @Post('grievances/:id/resolutions')
  resolve(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: resolveCaseSchema })
    { description }: z.output<typeof resolveCaseSchema>,
  ) {
    return this.resolutions.resolve(actor, id, description);
  }
}
