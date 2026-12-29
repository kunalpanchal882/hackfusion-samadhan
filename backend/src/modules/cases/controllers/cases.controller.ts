import {
  giveAnswersSchema,
  listCasesSchema,
  respondToResolutionSchema,
} from '@hackfusion/shared';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import type { z } from 'zod';
import {
  type Actor,
  AllowGuest,
  CurrentActor,
  Roles,
} from '../../auth/decorators/actor.js';
import { CurrentViewer, type Viewer } from '../decorators/viewer.js';
import { CaseQueriesService } from '../services/case-queries.service.js';
import { ResolutionsService } from '../services/resolutions.service.js';
import { SubmissionService } from '../services/submission.service.js';

@Controller()
export class CasesController {
  constructor(
    private readonly queries: CaseQueriesService,
    private readonly submission: SubmissionService,
    private readonly resolutions: ResolutionsService,
  ) {}

  @Get('grievances')
  list(
    @CurrentActor() actor: Actor,
    @Query({ schema: listCasesSchema }) query: z.output<typeof listCasesSchema>,
  ) {
    return this.queries.list(actor, query);
  }

  @AllowGuest()
  @Get('grievances/:id')
  get(@CurrentViewer() viewer: Viewer, @Param('id') id: string) {
    return this.queries.get(viewer, id);
  }

  @Get('grievances/:id/timeline')
  timeline(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.queries.timeline({ actor }, id);
  }

  @Roles('CITIZEN')
  @HttpCode(200)
  @Post('grievances/:id/answers')
  giveAnswers(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: giveAnswersSchema })
    { answers }: z.output<typeof giveAnswersSchema>,
  ) {
    return this.submission.giveAnswers(actor, id, answers);
  }

  @Roles('CITIZEN')
  @HttpCode(200)
  @Post('grievances/:id/resolution-response')
  respond(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: respondToResolutionSchema })
    body: z.output<typeof respondToResolutionSchema>,
  ) {
    return this.resolutions.respond(actor, id, body);
  }
}
