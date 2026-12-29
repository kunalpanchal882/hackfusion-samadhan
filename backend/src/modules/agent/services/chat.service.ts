import { randomUUID } from 'node:crypto';
import type { ServerResponse } from 'node:http';
import type { ChatDataParts, SendChatInput } from '@hackfusion/shared';
import { Injectable } from '@nestjs/common';
import {
  createUIMessageStream,
  pipeUIMessageStreamToResponse,
  type UIMessage,
} from 'ai';
import type { Viewer } from '../../cases/decorators/viewer.js';
import { ConversationsService } from '../../cases/services/conversations.service.js';
import type { AgentEvent } from '../domain/events.js';
import { AgentRunsService } from './agent-runs.service.js';
import { IntakeAgentService } from './intake-agent.service.js';

type ChatUIMessage = UIMessage<never, ChatDataParts>;

/** Turns one agent run into the stream that `useChat` reads. */
@Injectable()
export class ChatService {
  constructor(
    private readonly conversations: ConversationsService,
    private readonly runs: AgentRunsService,
    private readonly agent: IntakeAgentService,
  ) {}

  async reply(
    viewer: Viewer,
    conversationId: string,
    { message }: SendChatInput,
    response: ServerResponse,
  ): Promise<void> {
    const { language } = await this.conversations.get(viewer, conversationId);
    const question = await this.conversations.addMessage(
      viewer,
      conversationId,
      { content: message.text, clientMessageId: message.id },
    );
    // A retry after a lost connection gets the reply that was already written.
    const earlier = await this.conversations.replyTo(question.id);
    const runId = earlier
      ? null
      : await this.runs.start(conversationId, 'CHAT');

    const messageId = randomUUID();
    const textId = 'reply';
    const stream = createUIMessageStream<ChatUIMessage>({
      execute: async ({ writer }) => {
        writer.write({ type: 'start', messageId });
        writer.write({ type: 'text-start', id: textId });
        const emit = (event: AgentEvent) => {
          if (event.type === 'text') {
            writer.write({
              type: 'text-delta',
              id: textId,
              delta: event.delta,
            });
          } else if (event.type === 'step') {
            return;
          } else if (event.name === 'activity') {
            writer.write({
              type: 'data-activity',
              data: event.data,
              transient: true,
            });
          } else if (event.name === 'draft') {
            // The same ID replaces the earlier card instead of adding another.
            writer.write({ type: 'data-draft', id: 'draft', data: event.data });
          } else {
            writer.write({
              type: 'data-review',
              id: 'review',
              data: event.data,
            });
          }
        };
        if (runId) {
          // Not tied to the connection: a dropped phone still gets its answer saved.
          const text = await this.agent.run(runId, {
            viewer,
            conversationId,
            language,
            emit,
            style: 'chat',
          });
          await this.conversations.addReply(conversationId, question.id, text);
        } else {
          emit({ type: 'text', delta: earlier! });
        }
        writer.write({ type: 'text-end', id: textId });
        writer.write({ type: 'finish' });
      },
    });
    await pipeUIMessageStreamToResponse({
      response,
      stream,
      // Stops proxies from holding back the stream.
      headers: {
        'X-Accel-Buffering': 'no',
        'Cache-Control': 'no-cache, no-transform',
      },
    });
  }
}
