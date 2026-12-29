import {
  createDraftSchema,
  type DraftFields,
  draftFieldsSchema,
  submitDraftSchema,
} from '@hackfusion/shared';
import { Body, Controller, HttpCode, Param, Patch, Post } from '@nestjs/common';
import type { z } from 'zod';
import {
  type Actor,
  AllowGuest,
  CurrentActor,
  Roles,
} from '../../auth/decorators/actor.js';
import { CurrentViewer, type Viewer } from '../decorators/viewer.js';
import { DraftsService } from '../services/drafts.service.js';
import { SubmissionService } from '../services/submission.service.js';

@Controller()
export class DraftsController {
  constructor(
    private readonly drafts: DraftsService,
    private readonly submission: SubmissionService,
  ) {}

  @AllowGuest()
  @Post('grievances')
  createDraft(
    @CurrentViewer() viewer: Viewer,
    @Body({ schema: createDraftSchema })
    body: z.output<typeof createDraftSchema>,
  ) {
    return this.drafts.create(viewer, body);
  }

  @AllowGuest()
  @Patch('grievances/:id/draft')
  updateDraft(
    @CurrentViewer() viewer: Viewer,
    @Param('id') id: string,
    @Body({ schema: draftFieldsSchema }) body: DraftFields,
  ) {
    return this.drafts.update(viewer, id, body);
  }

  @AllowGuest()
  @HttpCode(200)
  @Post('grievances/:id/cancel')
  cancelDraft(@CurrentViewer() viewer: Viewer, @Param('id') id: string) {
    return this.drafts.cancel(viewer, id);
  }

  @Roles('CITIZEN')
  @HttpCode(200)
  @Post('grievances/:id/submit')
  submit(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: submitDraftSchema })
    { draftVersion }: z.output<typeof submitDraftSchema>,
  ) {
    return this.submission.submit(actor, id, draftVersion);
  }
}
