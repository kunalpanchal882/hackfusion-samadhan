import { Module } from '@nestjs/common';
import { AgentModule } from '../agent/agent.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { CasesModule } from '../cases/cases.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { WhatsAppModule } from '../whatsapp/whatsapp.module.js';
import { VapiController } from './controllers/vapi.controller.js';
import { CallRecordsService } from './services/call-records.service.js';
import { CallsService } from './services/calls.service.js';
import { PhoneCheckService } from './services/phone-check.service.js';
import { SpokenAssistantService } from './services/spoken-assistant.service.js';
import { SpokenReviewService } from './services/spoken-review.service.js';
import { SpokenVoiceService } from './services/spoken-voice.service.js';
import { WhatsAppOfferService } from './services/whatsapp-offer.service.js';

@Module({
  imports: [
    AgentModule,
    AuthModule,
    CasesModule,
    NotificationsModule,
    WhatsAppModule,
  ],
  controllers: [VapiController],
  providers: [
    CallRecordsService,
    CallsService,
    PhoneCheckService,
    SpokenAssistantService,
    SpokenReviewService,
    SpokenVoiceService,
    WhatsAppOfferService,
  ],
})
export class PhoneModule {}
