import {
  assignTaskSchema,
  listTasksSchema,
  taskNoteSchema,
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
  CurrentActor,
  Roles,
} from '../../auth/decorators/actor.js';
import { TaskQueriesService } from '../services/task-queries.service.js';
import { TaskWorkService } from '../services/task-work.service.js';

@Controller()
export class TasksController {
  constructor(
    private readonly queries: TaskQueriesService,
    private readonly work: TaskWorkService,
  ) {}

  @Roles('OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER')
  @Get('tasks')
  list(
    @CurrentActor() actor: Actor,
    @Query({ schema: listTasksSchema }) query: z.output<typeof listTasksSchema>,
  ) {
    return this.queries.list(actor, query);
  }

  @Roles('OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER')
  @HttpCode(200)
  @Post('tasks/:id/start')
  start(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.work.start(actor, id);
  }

  @Roles('SUPERVISOR', 'SENIOR_OFFICER')
  @HttpCode(200)
  @Post('tasks/:id/assign')
  assign(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: assignTaskSchema })
    { officerId }: z.output<typeof assignTaskSchema>,
  ) {
    return this.work.assign(actor, id, officerId);
  }

  @Roles('OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER')
  @HttpCode(200)
  @Post('tasks/:id/progress')
  progress(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: taskNoteSchema }) { note }: z.output<typeof taskNoteSchema>,
  ) {
    return this.work.addProgress(actor, id, note);
  }

  @Roles('OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER')
  @HttpCode(200)
  @Post('tasks/:id/complete')
  complete(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: taskNoteSchema }) { note }: z.output<typeof taskNoteSchema>,
  ) {
    return this.work.complete(actor, id, note);
  }
}
