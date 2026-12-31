import { ConflictException, Injectable } from '@nestjs/common';
import { FILLER_AFTER_MS } from '../../../constants/phone.js';
import type { AgentEvent } from '../../agent/domain/events.js';
import { AgentRunsService } from '../../agent/services/agent-runs.service.js';
import { IntakeAgentService } from '../../agent/services/intake-agent.service.js';
import type { MessageOrigin } from '../../cases/services/conversations.service.js';
import { ConversationsService } from '../../cases/services/conversations.service.js';
import type { Caller } from './caller.js';
import { PhoneCheckService } from './phone-check.service.js';
import { SpokenReviewService } from './spoken-review.service.js';
import { WhatsAppOfferService } from './whatsapp-offer.service.js';

/** Lets the same assistant as the website talk, then does what it asked the system to do. */
@Injectable()
export class SpokenAssistantService {
  constructor(
    private readonly conversations: ConversationsService,
    private readonly runs: AgentRunsService,
    private readonly agent: IntakeAgentService,
    private readonly review: SpokenReviewService,
    private readonly check: PhoneCheckService,
    private readonly offers: WhatsAppOfferService,
  ) {}

  async reply(
    caller: Caller,
    text: string,
    type: MessageOrigin['type'] = 'TRANSCRIPT',
  ): Promise<void> {
    const { call, language } = caller;
    const { conversationId, viewer } = call;
    const origin: MessageOrigin = {
      channel: 'PHONE_CALL',
      type,
      callSessionId: call.id,
    };
    const question = await this.conversations.addMessage(
      viewer,
      conversationId,
      { content: text.slice(0, 5000), clientMessageId: caller.turnId },
      origin,
    );
    // Vapi repeats a request after a lost connection.
    const earlier = await this.conversations.replyTo(question.id);
    if (earlier) return caller.stream(earlier);

    let runId: string;
    try {
      runId = await this.runs.start(conversationId, 'PHONE_CALL');
    } catch (error) {
      if (!(error instanceof ConflictException)) throw error;
      return caller.say('problem');
    }
    let next: { draftId: string } | 'verify-phone' | 'offer-whatsapp' | null =
      null;
    // A live voice fills the wait by itself.
    const filler =
      caller.voice === null
        ? setTimeout(() => caller.say('oneMoment'), FILLER_AFTER_MS)
        : undefined;
    const emit = (event: AgentEvent) => {
      if (event.type === 'text') {
        clearTimeout(filler);
        caller.stream(event.delta);
      } else if (event.type === 'step') {
        next = event.step;
      } else if (event.name === 'review') {
        next = { draftId: event.data.grievanceId };
      }
    };
    const answer = await this.agent
      .run(runId, {
        viewer,
        conversationId,
        language,
        onlyLanguage: call.language ?? undefined,
        style: 'phone',
        emit,
      })
      .finally(() => clearTimeout(filler));
    await this.conversations.addReply(conversationId, question.id, answer, {
      ...origin,
      type: 'TRANSCRIPT',
    });
    caller.stream(' ');
    await this.follow(caller, next);
  }

  private async follow(
    caller: Caller,
    next: { draftId: string } | 'verify-phone' | 'offer-whatsapp' | null,
  ) {
    if (next === 'verify-phone') await this.check.start(caller, null);
    else if (next === 'offer-whatsapp') this.offers.offerToContinue(caller);
    else if (next) await this.review.read(caller, next.draftId);
  }
}
