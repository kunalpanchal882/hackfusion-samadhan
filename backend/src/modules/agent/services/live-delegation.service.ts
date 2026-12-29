import { Injectable } from '@nestjs/common';
import { AGENT_FALLBACK } from '../../../constants/agent-messages.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { announceConversation } from '../../case-core/case-events.js';
import { AgentRunsService } from './agent-runs.service.js';
import { IntakeAgentService } from './intake-agent.service.js';
import type { CallOwner } from './live-call.js';

/** Does the work that the voice model hands over, with the same agent as the chat. */
@Injectable()
export class LiveDelegationService {
  constructor(
    private readonly runs: AgentRunsService,
    private readonly agent: IntakeAgentService,
    private readonly prisma: PrismaService,
  ) {}

  async run({ actor, conversationId, language }: CallOwner): Promise<string> {
    let runId: string;
    try {
      runId = await this.runs.start(conversationId, 'LIVE_VOICE');
    } catch {
      // The citizen is also typing in the chat, which is still being answered.
      return AGENT_FALLBACK[language];
    }
    let changed = false;
    const text = await this.agent.run(
      runId,
      {
        viewer: { actor },
        conversationId,
        language,
        emit: (event) => {
          changed ||= event.type === 'data' && event.name !== 'activity';
        },
      },
      { spoken: true },
    );
    // Audio has no place for a draft card, so tell the open page to load it.
    if (changed) {
      await announceConversation(this.prisma, actor.userId, conversationId);
    }
    return text;
  }
}
