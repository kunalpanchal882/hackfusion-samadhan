import {
  addMessageSchema,
  createConversationSchema,
  createDraftSchema,
  type DraftFields,
  draftFieldsSchema,
  giveAnswersSchema,
  listCasesSchema,
  publicUpdateSchema,
  resolveCaseSchema,
  respondToResolutionSchema,
  reviewCaseSchema,
  submitDraftSchema,
  uploadSchema,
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
  Res,
  StreamableFile,
  UploadedFile as Uploaded,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import type { z } from 'zod';
import { type Actor, AllowGuest, CurrentActor, Roles } from '../auth/actor.js';
import { SessionsService } from '../auth/sessions.service.js';
import { AUTH_THROTTLE } from '../constants/auth.js';
import { MAX_UPLOAD_BYTES } from '../constants/cases.js';
import {
  AttachmentsService,
  type UploadedFile,
} from './attachments.service.js';
import { CasesService } from './cases.service.js';
import { ConversationsService } from './conversations.service.js';
import { DeadlineChecksService } from './deadline-checks.service.js';
import { CurrentViewer, type Viewer } from './viewer.js';

@Controller()
export class CasesController {
  constructor(
    private readonly cases: CasesService,
    private readonly conversations: ConversationsService,
    private readonly attachments: AttachmentsService,
    private readonly checks: DeadlineChecksService,
    private readonly sessions: SessionsService,
  ) {}

  // Before and during intake. Guests can do all of this except submit.

  @AllowGuest()
  @Throttle(AUTH_THROTTLE)
  @Post('conversations')
  async startConversation(
    @CurrentViewer() viewer: Viewer,
    @Body({ schema: createConversationSchema })
    { language }: z.output<typeof createConversationSchema>,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { conversation, guestToken } = await this.conversations.start(
      viewer,
      language,
    );
    if (guestToken) this.sessions.setGuestCookie(response, guestToken);
    return conversation;
  }

  @Roles('CITIZEN')
  @Get('conversations')
  listConversations(@CurrentActor() actor: Actor) {
    return this.conversations.list(actor.userId);
  }

  @AllowGuest()
  @Get('conversations/:id/messages')
  messages(@CurrentViewer() viewer: Viewer, @Param('id') id: string) {
    return this.conversations.messages(viewer, id);
  }

  @AllowGuest()
  @Post('conversations/:id/messages')
  addMessage(
    @CurrentViewer() viewer: Viewer,
    @Param('id') id: string,
    @Body({ schema: addMessageSchema }) body: z.output<typeof addMessageSchema>,
  ) {
    return this.conversations.addMessage(viewer, id, body);
  }

  @AllowGuest()
  @Post('grievances')
  createDraft(
    @CurrentViewer() viewer: Viewer,
    @Body({ schema: createDraftSchema })
    body: z.output<typeof createDraftSchema>,
  ) {
    return this.cases.createDraft(viewer, body);
  }

  @AllowGuest()
  @Patch('grievances/:id/draft')
  updateDraft(
    @CurrentViewer() viewer: Viewer,
    @Param('id') id: string,
    @Body({ schema: draftFieldsSchema }) body: DraftFields,
  ) {
    return this.cases.updateDraft(viewer, id, body);
  }

  @AllowGuest()
  @HttpCode(200)
  @Post('grievances/:id/cancel')
  cancelDraft(@CurrentViewer() viewer: Viewer, @Param('id') id: string) {
    return this.cases.cancelDraft(viewer, id);
  }

  @AllowGuest()
  @Get('grievances/:id')
  get(@CurrentViewer() viewer: Viewer, @Param('id') id: string) {
    return this.cases.get(viewer, id);
  }

  @AllowGuest()
  @Post('grievances/:id/attachments')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: MAX_UPLOAD_BYTES } }),
  )
  upload(
    @CurrentViewer() viewer: Viewer,
    @Param('id') id: string,
    @Body({ schema: uploadSchema }) body: z.output<typeof uploadSchema>,
    @Uploaded() file: UploadedFile | undefined,
  ) {
    return this.attachments.add(viewer, id, body, file);
  }

  @AllowGuest()
  @Get('attachments/:id/content')
  async download(
    @CurrentViewer() viewer: Viewer,
    @Param('id') id: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const file = await this.attachments.open(viewer, id);
    response.set({
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "sandbox; default-src 'none'",
    });
    return new StreamableFile(file.content, {
      type: file.mimeType,
      length: file.sizeBytes,
      disposition: file.mimeType.startsWith('image/') ? 'inline' : 'attachment',
    });
  }

  // Signed-in citizens.

  @Roles('CITIZEN')
  @HttpCode(200)
  @Post('grievances/:id/submit')
  submit(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: submitDraftSchema })
    { draftVersion }: z.output<typeof submitDraftSchema>,
  ) {
    return this.cases.submit(actor, id, draftVersion);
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
    return this.cases.giveAnswers(actor, id, answers);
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
    return this.cases.respond(actor, id, body);
  }

  // Everyone with access to the case.

  @Get('grievances')
  list(
    @CurrentActor() actor: Actor,
    @Query({ schema: listCasesSchema }) query: z.output<typeof listCasesSchema>,
  ) {
    return this.cases.list(actor, query);
  }

  @Get('grievances/:id/timeline')
  timeline(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.cases.timeline({ actor }, id);
  }

  // Staff.

  @Roles('OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER')
  @HttpCode(200)
  @Post('grievances/:id/review')
  review(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: reviewCaseSchema }) body: z.output<typeof reviewCaseSchema>,
  ) {
    return this.cases.review(actor, id, body);
  }

  @Roles('OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER')
  @HttpCode(200)
  @Post('grievances/:id/updates')
  publishUpdate(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: publicUpdateSchema })
    { update }: z.output<typeof publicUpdateSchema>,
  ) {
    return this.cases.publishUpdate(actor, id, update);
  }

  @Roles('OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER')
  @HttpCode(200)
  @Post('grievances/:id/resolutions')
  resolve(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: resolveCaseSchema })
    { description }: z.output<typeof resolveCaseSchema>,
  ) {
    return this.cases.resolve(actor, id, description);
  }

  /** Runs the minute-by-minute checks now. Useful right after moving the demo clock. */
  @Roles('ADMIN')
  @HttpCode(200)
  @Post('admin/deadline-checks')
  runChecks() {
    return this.checks.run();
  }
}
