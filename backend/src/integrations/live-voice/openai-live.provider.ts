import { createOpenAI } from '@ai-sdk/openai';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { WebSocket } from 'ws';
import { ENV } from '../../config/config.module.js';
import type { Env } from '../../config/env.js';
import {
  type LiveConnection,
  type LiveEvent,
  type LiveSessionRequest,
  LiveVoiceProvider,
} from './live-voice.provider.js';

const CONNECT_TIMEOUT_MS = 10_000;

/**
 * OpenAI's full-duplex model over WebRTC. The API key stays here: the browser only exchanges SDP.
 * The server joins the same session over a second connection to do the delegated work.
 */
@Injectable()
export class OpenAiLiveProvider extends LiveVoiceProvider {
  readonly available: boolean;
  private readonly logger = new Logger(OpenAiLiveProvider.name);

  constructor(@Inject(ENV) private readonly env: Env) {
    super();
    this.available = Boolean(env.OPENAI_API_KEY);
  }

  createSession({ sdp, instructions, history }: LiveSessionRequest) {
    return this.model().doCreateWebRTCSession({
      sdp,
      abortSignal: AbortSignal.timeout(CONNECT_TIMEOUT_MS),
      sessionConfig: {
        instructions,
        // The provider option of the same name only takes voices we made ourselves.
        voice: this.env.LIVE_VOICE,
        providerOptions: {
          openai: {
            store: false,
            delegation: { type: 'client' },
            input: history.map(({ role, text }) =>
              role === 'user'
                ? {
                    type: 'message',
                    role,
                    content: [{ type: 'input_text', text }],
                  }
                : {
                    type: 'message',
                    role,
                    content: [{ type: 'output_text', text }],
                  },
            ),
            // The browser may only end the call and read captions. It cannot give the model
            // context or instructions.
            client: {
              dataChannel: {
                allowedClientEvents: ['session.close'],
                allowedServerEvents: [
                  { type: 'session.started' },
                  { type: 'session.closed' },
                  { type: 'session.usage.updated' },
                  { type: 'session.delegation.created' },
                  { type: 'session.input_transcript.delta' },
                  { type: 'session.output_transcript.delta' },
                  { type: 'error' },
                ],
              },
            },
          },
        },
      },
    });
  }

  attach(
    sessionId: string,
    onEvent: (event: LiveEvent) => void,
  ): Promise<LiveConnection> {
    const model = this.model();
    const parse = model.createServerEventParser();
    const socket = new WebSocket(
      `wss://api.openai.com/v1/live/sessions/${encodeURIComponent(sessionId)}/attach`,
      {
        headers: { Authorization: `Bearer ${this.env.OPENAI_API_KEY}` },
        handshakeTimeout: CONNECT_TIMEOUT_MS,
      },
    );
    let closed = false;
    const close = (reason: string) => {
      if (closed) return;
      closed = true;
      onEvent({ type: 'closed', reason });
      socket.close();
    };
    const send = (message: unknown) => {
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify(message));
      }
    };

    socket.on('message', (data) => {
      try {
        const raw: unknown = JSON.parse((data as Buffer).toString('utf8'));
        for (const event of parse(raw)) {
          if (event.type === 'transcript-fragment') {
            onEvent({
              type: 'transcript',
              role: event.speaker,
              delta: event.delta,
            });
          } else if (event.type === 'delegation-created') {
            onEvent({ type: 'delegation', delegationId: event.delegationId });
          } else if (event.type === 'session-closed') {
            close(event.reason ?? 'closed');
          }
        }
      } catch (error) {
        this.logger.warn(`Unreadable live event: ${(error as Error).name}`);
      }
    });
    return new Promise((resolve, reject) => {
      socket.once('open', () =>
        resolve({
          answer: (delegationId, text) =>
            send(
              model.serializeClientEvent({
                type: 'context-append',
                delegationId,
                content: text,
                providerOptions: { openai: { channel: 'commentary' } },
              }),
            ),
          close: () => send({ type: 'session.close' }),
        }),
      );
      socket.on('error', (error) => {
        reject(error);
        close('connection_lost');
      });
      socket.on('close', () => close('connection_lost'));
    });
  }

  private model() {
    return createOpenAI({
      apiKey: this.env.OPENAI_API_KEY,
    }).experimental_realtime(this.env.LIVE_MODEL, { api: 'live' });
  }
}
