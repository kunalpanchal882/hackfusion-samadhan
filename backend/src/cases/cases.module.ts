import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { FileStorage } from '../integrations/storage.js';
import { PolicyModule } from '../policy/policy.module.js';
import { TasksModule } from '../tasks/tasks.module.js';
import { AttachmentsService } from './attachments.service.js';
import { CasesController } from './cases.controller.js';
import { CasesService } from './cases.service.js';
import { ConversationsService } from './conversations.service.js';
import { DeadlineChecksService } from './deadline-checks.service.js';
import { EscalationService } from './escalation.service.js';

@Module({
  imports: [AuthModule, PolicyModule, TasksModule],
  controllers: [CasesController],
  providers: [
    AttachmentsService,
    CasesService,
    ConversationsService,
    DeadlineChecksService,
    EscalationService,
    FileStorage,
  ],
  exports: [CasesService, ConversationsService],
})
export class CasesModule {}
