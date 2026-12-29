import {
  addTasksSchema,
  assignTaskSchema,
  decideLoopSchema,
  listTasksSchema,
  requestTransferSchema,
  reviewTransferSchema,
  setDependenciesSchema,
  taskNoteSchema,
} from '@hackfusion/shared';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import type { z } from 'zod';
import { type Actor, CurrentActor, Roles } from '../auth/actor.js';
import { TasksService } from './tasks.service.js';

@Controller()
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Get('grievances/:id/tasks')
  listForCase(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.tasks.listForCase(actor, id);
  }

  @Roles('OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER')
  @Post('grievances/:id/tasks')
  add(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: addTasksSchema }) body: z.output<typeof addTasksSchema>,
  ) {
    return this.tasks.addTasks(actor, id, body);
  }

  @Roles('OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER')
  @Get('tasks')
  list(
    @CurrentActor() actor: Actor,
    @Query({ schema: listTasksSchema }) query: z.output<typeof listTasksSchema>,
  ) {
    return this.tasks.list(actor, query);
  }

  @Roles('OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER')
  @Put('tasks/:id/dependencies')
  setDependencies(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: setDependenciesSchema })
    { dependsOn }: z.output<typeof setDependenciesSchema>,
  ) {
    return this.tasks.setDependencies(actor, id, dependsOn);
  }

  @Roles('OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER')
  @HttpCode(200)
  @Post('tasks/:id/start')
  start(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.tasks.start(actor, id);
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
    return this.tasks.assign(actor, id, officerId);
  }

  @Roles('OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER')
  @HttpCode(200)
  @Post('tasks/:id/progress')
  progress(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: taskNoteSchema }) { note }: z.output<typeof taskNoteSchema>,
  ) {
    return this.tasks.addProgress(actor, id, note);
  }

  @Roles('OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER')
  @HttpCode(200)
  @Post('tasks/:id/complete')
  complete(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: taskNoteSchema }) { note }: z.output<typeof taskNoteSchema>,
  ) {
    return this.tasks.complete(actor, id, note);
  }

  @Roles('OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER')
  @Post('tasks/:id/transfers')
  requestTransfer(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: requestTransferSchema })
    body: z.output<typeof requestTransferSchema>,
  ) {
    return this.tasks.requestTransfer(actor, id, body);
  }

  @Roles('SUPERVISOR', 'SENIOR_OFFICER')
  @HttpCode(200)
  @Post('transfers/:id/review')
  reviewTransfer(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: reviewTransferSchema })
    body: z.output<typeof reviewTransferSchema>,
  ) {
    return this.tasks.reviewTransfer(actor, id, body);
  }

  @Roles('SENIOR_OFFICER')
  @HttpCode(200)
  @Post('tasks/:id/decide-loop')
  decideLoop(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: decideLoopSchema }) body: z.output<typeof decideLoopSchema>,
  ) {
    return this.tasks.decideLoop(actor, id, body);
  }

  @Roles('SENIOR_OFFICER')
  @Get('senior-officer/overview')
  seniorOverview(@CurrentActor() actor: Actor) {
    return this.tasks.seniorOverview(actor);
  }
}
