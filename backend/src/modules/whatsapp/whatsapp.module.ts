import { Module } from '@nestjs/common';
import { AgentModule } from '../agent/agent.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { CasesModule } from '../cases/cases.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { WhatsAppAdminController } from './controllers/whatsapp-admin.controller.js';
import { WhatsAppController } from './controllers/whatsapp.controller.js';
import { AssistantService } from './services/assistant.service.js';
import { ChoicesService } from './services/choices.service.js';
import { CommandsService } from './services/commands.service.js';
import { ContactsService } from './services/contacts.service.js';
import { DangerCheckService } from './services/danger-check.service.js';
import { FilesService } from './services/files.service.js';
import { HandoffService } from './services/handoff.service.js';
import { InboundService } from './services/inbound.service.js';
import { LinkService } from './services/link.service.js';
import { RepliesService } from './services/replies.service.js';
import { ReviewsService } from './services/reviews.service.js';
import { VerificationService } from './services/verification.service.js';

@Module({
  imports: [AgentModule, AuthModule, CasesModule, NotificationsModule],
  controllers: [WhatsAppAdminController, WhatsAppController],
  providers: [
    AssistantService,
    ChoicesService,
    CommandsService,
    ContactsService,
    DangerCheckService,
    FilesService,
    HandoffService,
    InboundService,
    LinkService,
    RepliesService,
    ReviewsService,
    VerificationService,
  ],
  exports: [HandoffService],
})
export class WhatsAppModule {}
