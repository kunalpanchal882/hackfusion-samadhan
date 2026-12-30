import { Module } from '@nestjs/common';
import { CasesModule } from '../cases/cases.module.js';
import { PolicyModule } from '../policy/policy.module.js';
import { AiReviewController } from './controllers/ai-review.controller.js';
import { ChatController } from './controllers/chat.controller.js';
import { LiveController } from './controllers/live.controller.js';
import { AiReviewService } from './services/ai-review.service.js';
import { CaseAssessmentService } from './services/case-assessment.service.js';
import { CaseTracesService } from './services/case-traces.service.js';
import { CaseSearchService } from './services/case-search.service.js';
import { PrecedentsService } from './services/precedents.service.js';
import { TriageChangesService } from './services/triage-changes.service.js';
import { AgentWorkerService } from './services/agent-worker.service.js';
import { EvidenceCheckService } from './services/evidence-check.service.js';
import { PhotoComparisonService } from './services/photo-comparison.service.js';
import { TriageService } from './services/triage.service.js';
import { AgentRunsService } from './services/agent-runs.service.js';
import { CallSessionsService } from './services/call-sessions.service.js';
import { ChatService } from './services/chat.service.js';
import { IntakeAgentService } from './services/intake-agent.service.js';
import { IntakeToolsService } from './services/intake-tools.service.js';
import { LiveDelegationService } from './services/live-delegation.service.js';
import { LiveSessionsService } from './services/live-sessions.service.js';

@Module({
  imports: [CasesModule, PolicyModule],
  controllers: [ChatController, LiveController, AiReviewController],
  providers: [
    AgentRunsService,
    AiReviewService,
    CaseAssessmentService,
    CaseSearchService,
    CaseTracesService,
    PrecedentsService,
    TriageChangesService,
    TriageService,
    AgentWorkerService,
    EvidenceCheckService,
    PhotoComparisonService,
    CallSessionsService,
    ChatService,
    IntakeAgentService,
    IntakeToolsService,
    LiveDelegationService,
    LiveSessionsService,
  ],
  exports: [AgentRunsService, AiReviewService, IntakeAgentService],
})
export class AgentModule {}
