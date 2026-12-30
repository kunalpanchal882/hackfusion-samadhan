import {
  answerPlanSchema,
  caseMessageSchema,
  changePlanSchema,
} from '@hackfusion/shared';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import type { z } from 'zod';
import {
  type Actor,
  CurrentActor,
  Roles,
} from '../../auth/decorators/actor.js';
import { CaseMessagesService } from '../services/case-messages.service.js';
import { PlanAnswersService } from '../services/plan-answers.service.js';
import { PlanChangesService } from '../services/plan-changes.service.js';
import { PlanQueriesService } from '../services/plan-queries.service.js';

@Controller()
export class PlansController {
  constructor(
    private readonly queries: PlanQueriesService,
    private readonly answers: PlanAnswersService,
    private readonly changes: PlanChangesService,
    private readonly messages: CaseMessagesService,
  ) {}

  @Roles('SUPERVISOR')
  @Get('plans')
  waiting(@CurrentActor() actor: Actor) {
    return this.queries.waitingFor(actor);
  }

  @Roles('OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER', 'ADMIN')
  @Get('grievances/:id/plan')
  get(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.queries.get(actor, id);
  }

  @Roles('SUPERVISOR', 'SENIOR_OFFICER')
  @HttpCode(204)
  @Put('grievances/:id/plan')
  change(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: changePlanSchema }) body: z.output<typeof changePlanSchema>,
  ) {
    return this.changes.change(actor, id, body);
  }

  @Roles('SUPERVISOR')
  @HttpCode(204)
  @Post('grievances/:id/plan/answers')
  answer(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: answerPlanSchema }) body: z.output<typeof answerPlanSchema>,
  ) {
    return this.answers.answer(actor, id, body);
  }

  @Roles('OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER')
  @HttpCode(204)
  @Post('grievances/:id/plan/messages')
  write(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: caseMessageSchema })
    body: z.output<typeof caseMessageSchema>,
  ) {
    return this.messages.add(actor, id, body);
  }
}
