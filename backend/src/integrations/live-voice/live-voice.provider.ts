export interface LiveSessionRequest {
  sdp: string;
  instructions: string;
  /** Earlier turns, so a voice call continues the same conversation. */
  history: { role: 'user' | 'assistant'; text: string }[];
}

export type LiveEvent =
  | { type: 'transcript'; role: 'user' | 'assistant'; delta: string }
  /** The voice model wants the backend to act on what was said so far. */
  | { type: 'delegation'; delegationId: string }
  | { type: 'closed'; reason: string };

/** Our side of a running voice call. The browser holds the audio side. */
export interface LiveConnection {
  /** Gives the voice model a result to say aloud. */
  answer(delegationId: string, text: string): void;
  close(): void;
}

export abstract class LiveVoiceProvider {
  abstract readonly available: boolean;
  abstract createSession(
    request: LiveSessionRequest,
  ): Promise<{ sdp: string; sessionId: string }>;
  /** Calls `onEvent` with `closed` exactly once, also when the connection is lost. */
  abstract attach(
    sessionId: string,
    onEvent: (event: LiveEvent) => void,
  ): Promise<LiveConnection>;
}
