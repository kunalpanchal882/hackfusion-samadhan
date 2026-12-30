import { Module } from '@nestjs/common';
import { PlansController } from './controllers/plans.controller.js';
import { CaseMessagesService } from './services/case-messages.service.js';
import { PlanAnswersService } from './services/plan-answers.service.js';
import { PlanChangesService } from './services/plan-changes.service.js';
import { PlanQueriesService } from './services/plan-queries.service.js';
import { PlanRoundsService } from './services/plan-rounds.service.js';

@Module({
  controllers: [PlansController],
  providers: [
    CaseMessagesService,
    PlanAnswersService,
    PlanChangesService,
    PlanQueriesService,
    PlanRoundsService,
  ],
  exports: [PlanRoundsService],
})
export class PlansModule {}
