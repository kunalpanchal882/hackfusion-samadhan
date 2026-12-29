import { addTasksSchema, setDependenciesSchema } from '@hackfusion/shared';
import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import type { z } from 'zod';
import {
  type Actor,
  CurrentActor,
  Roles,
} from '../../auth/decorators/actor.js';
import { TaskPlanningService } from '../services/task-planning.service.js';
import { TaskQueriesService } from '../services/task-queries.service.js';

@Controller()
export class CaseTasksController {
  constructor(
    private readonly queries: TaskQueriesService,
    private readonly planning: TaskPlanningService,
  ) {}

  @Get('grievances/:id/tasks')
  listForCase(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.queries.listForCase(actor, id);
  }

  @Roles('OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER')
  @Post('grievances/:id/tasks')
  add(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: addTasksSchema }) body: z.output<typeof addTasksSchema>,
  ) {
    return this.planning.addTasks(actor, id, body);
  }

  @Roles('OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER')
  @Put('tasks/:id/dependencies')
  setDependencies(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: setDependenciesSchema })
    { dependsOn }: z.output<typeof setDependenciesSchema>,
  ) {
    return this.planning.setDependencies(actor, id, dependsOn);
  }
}
