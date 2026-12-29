import {
  decideLoopSchema,
  requestTransferSchema,
  reviewTransferSchema,
} from '@hackfusion/shared';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import type { z } from 'zod';
import {
  type Actor,
  CurrentActor,
  Roles,
} from '../../auth/decorators/actor.js';
import { TaskTransfersService } from '../services/task-transfers.service.js';
import { HandoffLoopsService } from '../services/handoff-loops.service.js';

@Controller()
export class TransfersController {
  constructor(
    private readonly transfers: TaskTransfersService,
    private readonly loops: HandoffLoopsService,
  ) {}

  @Roles('OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER')
  @Post('tasks/:id/transfers')
  requestTransfer(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: requestTransferSchema })
    body: z.output<typeof requestTransferSchema>,
  ) {
    return this.transfers.request(actor, id, body);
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
    return this.transfers.review(actor, id, body);
  }

  @Roles('SENIOR_OFFICER')
  @HttpCode(200)
  @Post('tasks/:id/decide-loop')
  decideLoop(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: decideLoopSchema }) body: z.output<typeof decideLoopSchema>,
  ) {
    return this.loops.decide(actor, id, body);
  }
}
