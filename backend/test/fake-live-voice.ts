import type {
  LiveConnection,
  LiveEvent,
  LiveSessionRequest,
  LiveVoiceProvider,
} from '../src/integrations/live-voice/live-voice.provider.js';

/** Stands in for OpenAI. A test plays the voice model by sending events. */
export class FakeLiveVoice implements LiveVoiceProvider {
  available = true;
  failAttach = false;
  requests: LiveSessionRequest[] = [];
  answers: { delegationId: string; text: string }[] = [];
  send: (event: LiveEvent) => void = () => undefined;

  createSession(request: LiveSessionRequest) {
    this.requests.push(request);
    return Promise.resolve({
      sdp: 'answer',
      sessionId: `live_${crypto.randomUUID()}`,
    });
  }

  attach(
    _sessionId: string,
    onEvent: (event: LiveEvent) => void,
  ): Promise<LiveConnection> {
    if (this.failAttach) {
      onEvent({ type: 'closed', reason: 'connection_lost' });
      return Promise.reject(new Error('refused'));
    }
    this.send = onEvent;
    return Promise.resolve({
      answer: (delegationId: string, text: string) =>
        this.answers.push({ delegationId, text }),
      close: () => onEvent({ type: 'closed', reason: 'close_requested' }),
    });
  }
}
