import { Module } from '@nestjs/common';
import { CasesModule } from '../cases/cases.module.js';
import { PolicyModule } from '../policy/policy.module.js';
import { ChatController } from './controllers/chat.controller.js';
import { LiveController } from './controllers/live.controller.js';
import { AgentRunsService } from './services/agent-runs.service.js';
import { CallSessionsService } from './services/call-sessions.service.js';
import { ChatService } from './services/chat.service.js';
import { IntakeAgentService } from './services/intake-agent.service.js';
import { IntakeToolsService } from './services/intake-tools.service.js';
import { LiveDelegationService } from './services/live-delegation.service.js';
import { LiveSessionsService } from './services/live-sessions.service.js';

@Module({
  imports: [CasesModule, PolicyModule],
  controllers: [ChatController, LiveController],
  providers: [
    AgentRunsService,
    CallSessionsService,
    ChatService,
    IntakeAgentService,
    IntakeToolsService,
    LiveDelegationService,
    LiveSessionsService,
  ],
})
export class AgentModule {}
