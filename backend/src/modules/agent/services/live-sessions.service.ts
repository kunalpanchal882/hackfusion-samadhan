import type { LiveSession } from '@hackfusion/shared';
import {
  ConflictException,
  Injectable,
  Logger,
  type OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { LIVE_MAX_DURATION_MS } from '../../../constants/agent.js';
import { liveVoicePrompt } from '../../../constants/prompts/live-voice.js';
import {
  type LiveConnection,
  LiveVoiceProvider,
} from '../../../integrations/live-voice/live-voice.provider.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { ConversationsService } from '../../cases/services/conversations.service.js';
import { CallSessionsService } from './call-sessions.service.js';
import { LiveCall } from './live-call.js';
import { LiveDelegationService } from './live-delegation.service.js';

const HISTORY_FOR_VOICE = 20;

/** Starts browser voice calls and joins each one from the server. */
@Injectable()
export class LiveSessionsService implements OnModuleDestroy {
  private readonly logger = new Logger(LiveSessionsService.name);
  /** One call per citizen. Each open call costs money. */
  private readonly calls = new Map<string, LiveConnection | null>();

  constructor(
    private readonly provider: LiveVoiceProvider,
    private readonly conversations: ConversationsService,
    private readonly sessions: CallSessionsService,
    private readonly delegation: LiveDelegationService,
  ) {}

  onModuleDestroy() {
    for (const connection of this.calls.values()) connection?.close();
  }

  async start(
    actor: Actor,
    conversationId: string,
    sdp: string,
  ): Promise<LiveSession> {
    if (!this.provider.available) {
      throw new ServiceUnavailableException('Voice is not available right now');
    }
    const viewer = { actor };
    const { language } = await this.conversations.get(viewer, conversationId);
    if (this.calls.has(actor.userId)) {
      throw new ConflictException('You already have a voice call open');
    }
    this.calls.set(actor.userId, null);
    try {
      const history = await this.conversations.messages(viewer, conversationId);
      const session = await this.provider.createSession({
        sdp,
        instructions: liveVoicePrompt(),
        history: history.slice(-HISTORY_FOR_VOICE).flatMap((message) =>
          message.content
            ? [
                {
                  role: message.role === 'CITIZEN' ? 'user' : 'assistant',
                  text: message.content,
                } as const,
              ]
            : [],
        ),
      });
      const callId = await this.sessions.open(
        conversationId,
        session.sessionId,
        language,
      );
      await this.join(session.sessionId, {
        actor,
        conversationId,
        callId,
        language,
      });
      return { sdp: session.sdp, sessionId: session.sessionId };
    } catch (error) {
      this.calls.delete(actor.userId);
      const { name, statusCode } = error as Error & { statusCode?: number };
      this.logger.error(
        `Voice call not started: ${name} ${statusCode ?? ''}`.trimEnd(),
      );
      throw new ServiceUnavailableException(
        'The voice call could not start. Try again, or use the chat.',
      );
    }
  }

  private async join(
    sessionId: string,
    owner: {
      actor: Actor;
      conversationId: string;
      callId: string;
      language: 'EN' | 'HI' | 'MR';
    },
  ) {
    let limit: NodeJS.Timeout | undefined;
    const call = new LiveCall(owner, this.delegation, this.sessions);
    const connection = await this.provider.attach(sessionId, (event) => {
      if (event.type === 'closed') {
        clearTimeout(limit);
        this.calls.delete(owner.actor.userId);
      }
      call.handle(event);
    });
    limit = setTimeout(() => connection.close(), LIVE_MAX_DURATION_MS);
    limit.unref();
    call.connected(connection);
    this.calls.set(owner.actor.userId, connection);
  }
}
