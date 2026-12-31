import { Module } from '@nestjs/common';
import { PlansModule } from '../plans/plans.module.js';
import { PolicyModule } from '../policy/policy.module.js';
import { CaseTasksController } from './controllers/case-tasks.controller.js';
import { SeniorOfficerController } from './controllers/senior-officer.controller.js';
import { TasksController } from './controllers/tasks.controller.js';
import { TransfersController } from './controllers/transfers.controller.js';
import { HandoffLoopsService } from './services/handoff-loops.service.js';
import { SeniorOverviewService } from './services/senior-overview.service.js';
import { TaskChangesService } from './services/task-changes.service.js';
import { TaskMoverService } from './services/task-mover.service.js';
import { TaskPlanningService } from './services/task-planning.service.js';
import { TaskQueriesService } from './services/task-queries.service.js';
import { TaskTransfersService } from './services/task-transfers.service.js';
import { TaskWorkService } from './services/task-work.service.js';

@Module({
  imports: [PlansModule, PolicyModule],
  controllers: [
    CaseTasksController,
    TasksController,
    TransfersController,
    SeniorOfficerController,
  ],
  providers: [
    HandoffLoopsService,
    SeniorOverviewService,
    TaskChangesService,
    TaskMoverService,
    TaskPlanningService,
    TaskQueriesService,
    TaskTransfersService,
    TaskWorkService,
  ],
  exports: [
    TaskPlanningService,
    TaskQueriesService,
    TaskTransfersService,
    TaskWorkService,
  ],
})
export class TasksModule {}
