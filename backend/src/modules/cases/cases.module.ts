import { Module } from '@nestjs/common';
import { FileStorage } from '../../integrations/storage/file-storage.js';
import { AuthModule } from '../auth/auth.module.js';
import { PolicyModule } from '../policy/policy.module.js';
import { TasksModule } from '../tasks/tasks.module.js';
import { AttachmentsController } from './controllers/attachments.controller.js';
import { CaseWorkController } from './controllers/case-work.controller.js';
import { CasesController } from './controllers/cases.controller.js';
import { ConversationsController } from './controllers/conversations.controller.js';
import { DeadlineChecksController } from './controllers/deadline-checks.controller.js';
import { DraftsController } from './controllers/drafts.controller.js';
import { AttachmentsService } from './services/attachments.service.js';
import { CaseChangesService } from './services/case-changes.service.js';
import { CaseQueriesService } from './services/case-queries.service.js';
import { CaseReviewService } from './services/case-review.service.js';
import { ConversationsService } from './services/conversations.service.js';
import { DeadlineChecksService } from './services/deadline-checks.service.js';
import { DraftsService } from './services/drafts.service.js';
import { EscalationService } from './services/escalation.service.js';
import { ResolutionsService } from './services/resolutions.service.js';
import { SubmissionService } from './services/submission.service.js';
import { UrgentDraftsService } from './services/urgent-drafts.service.js';

@Module({
  imports: [AuthModule, PolicyModule, TasksModule],
  controllers: [
    ConversationsController,
    DraftsController,
    CasesController,
    CaseWorkController,
    AttachmentsController,
    DeadlineChecksController,
  ],
  providers: [
    AttachmentsService,
    CaseChangesService,
    CaseQueriesService,
    CaseReviewService,
    ConversationsService,
    DeadlineChecksService,
    DraftsService,
    EscalationService,
    FileStorage,
    ResolutionsService,
    SubmissionService,
    UrgentDraftsService,
  ],
  exports: [
    CaseQueriesService,
    ConversationsService,
    DraftsService,
    ResolutionsService,
    SubmissionService,
  ],
})
export class CasesModule {}
