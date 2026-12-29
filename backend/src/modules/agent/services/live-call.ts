import { Logger } from '@nestjs/common';
import { LIVE_CONTEXT_MAX_CHARS } from '../../../constants/agent.js';
import type {
  LiveConnection,
  LiveEvent,
} from '../../../integrations/live-voice/live-voice.provider.js';
import type { Actor } from '../../auth/decorators/actor.js';
import {
  splitForSpeech,
  TranscriptBuffer,
  type Turn,
} from '../domain/transcript.js';
import type { CallSessionsService } from './call-sessions.service.js';
import type { LiveDelegationService } from './live-delegation.service.js';

export interface CallOwner {
  actor: Actor;
  conversationId: string;
  callId: string;
  language: 'EN' | 'HI' | 'MR';
}

/** State of one running call. Events are handled strictly in order. */
export class LiveCall {
  private readonly logger = new Logger(LiveCall.name);
  private readonly transcript = new TranscriptBuffer();
  private queue: Promise<void> = Promise.resolve();
  private connection: LiveConnection | null = null;
  private latestDelegation: string | null = null;

  constructor(
    private readonly owner: CallOwner,
    private readonly delegation: LiveDelegationService,
    private readonly sessions: CallSessionsService,
  ) {}

  connected(connection: LiveConnection) {
    this.connection = connection;
  }

  handle(event: LiveEvent) {
    switch (event.type) {
      case 'transcript': {
        const ended = this.transcript.add(event.role, event.delta);
        if (ended) this.save(ended);
        return;
      }
      case 'delegation': {
        // The event carries no text, so everything said up to now is the request.
        const spoken = this.transcript.take();
        if (spoken) this.save(spoken);
        this.latestDelegation = event.delegationId;
        this.enqueue(() => this.answer(event.delegationId));
        return;
      }
      case 'closed': {
        const last = this.transcript.take();
        if (last) this.save(last);
        this.enqueue(() =>
          this.sessions.close(this.owner.callId, event.reason),
        );
      }
    }
  }

  private save(turn: Turn) {
    this.enqueue(() => this.sessions.addTranscript(this.owner, turn));
  }

  private async answer(delegationId: string) {
    // The citizen already said more. The newer request includes everything in this one.
    if (delegationId !== this.latestDelegation) return;
    const text = await this.delegation.run(this.owner);
    for (const part of splitForSpeech(text, LIVE_CONTEXT_MAX_CHARS)) {
      this.connection?.answer(delegationId, part);
    }
  }

  private enqueue(work: () => Promise<void>) {
    this.queue = this.queue.then(work).catch((error: unknown) => {
      this.logger.error(`Voice call step failed: ${(error as Error).name}`);
    });
  }
}
