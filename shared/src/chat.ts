import { z } from "zod";
import type { CaseDetail } from "./cases.js";

/** One new message. The server loads the history itself and never trusts a client copy. */
export const sendChatSchema = z.object({
  message: z.object({
    /** Chosen by the device. Repeating it returns the same reply. */
    id: z.uuid(),
    text: z.string().trim().min(1).max(5000),
  }),
});
export type SendChatInput = z.infer<typeof sendChatSchema>;

/**
 * Data parts of the chat stream. Use them with `useChat` as
 * `UIMessage<never, ChatDataParts>`; each arrives as a `data-<name>` part.
 */
export type ChatDataParts = {
  /** The saved draft after every change. */
  draft: CaseDetail;
  /** Show the review card. Its button calls `POST /grievances/:id/submit`. */
  review: { grievanceId: string; draftVersion: number; signInRequired: boolean };
  /** What the assistant is doing, for a short status line. Not kept in the history. */
  activity: { label: "saving" | "checking" | "preparing-review" };
};

/** Sent by `experimental_useRealtime`. Any session settings from the browser are ignored. */
export const startLiveSchema = z.object({ sdp: z.string().min(1).max(100_000) });

export interface LiveSession {
  sdp: string;
  sessionId: string;
}

/** Data of the `conversation` event on the live stream. Refetch the conversation's draft. */
export interface ConversationEvent {
  conversationId: string;
}
