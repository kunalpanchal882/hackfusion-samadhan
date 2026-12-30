import {
  createDraftSchema,
  type DraftFields,
  draftFieldsSchema,
  type OpenConversation,
  openConversationSchema,
  submitDraftSchema,
  submitUrgentSchema,
} from '@hackfusion/shared';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { z } from 'zod';
import { AUTH_THROTTLE } from '../../../constants/auth.js';
import {
  type Actor,
  AllowGuest,
  CurrentActor,
  Roles,
} from '../../auth/decorators/actor.js';
import { CurrentViewer, type Viewer } from '../decorators/viewer.js';
import { CaseQueriesService } from '../services/case-queries.service.js';
import { DraftsService } from '../services/drafts.service.js';
import { SubmissionService } from '../services/submission.service.js';

@Controller()
export class DraftsController {
  constructor(
    private readonly drafts: DraftsService,
    private readonly submission: SubmissionService,
    private readonly queries: CaseQueriesService,
  ) {}

  /** For the report page: one conversation with its messages and draft. */
  @AllowGuest()
  @Get('conversations/current')
  current(
    @CurrentViewer() viewer: Viewer,
    @Query({ schema: openConversationSchema }) which: OpenConversation,
  ) {
    return this.queries.openConversation(viewer, which);
  }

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

  /** Danger to people. A guest sends it at once and can check their phone afterwards. */
  @AllowGuest()
  @Throttle(AUTH_THROTTLE)
  @HttpCode(200)
  @Post('grievances/:id/submit-urgent')
  submitUrgent(
    @CurrentViewer() viewer: Viewer,
    @Param('id') id: string,
    @Body({ schema: submitUrgentSchema })
    { draftVersion, phone }: z.output<typeof submitUrgentSchema>,
  ) {
    return this.submission.submitUrgent(viewer, id, draftVersion, 'WEB', phone);
  }
}
