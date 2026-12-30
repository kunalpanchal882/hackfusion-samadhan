import { useChat } from "@ai-sdk/react";
import type { CaseDetail, ChatDataParts, ChatMessage } from "@hackfusion/shared";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useState } from "react";
import { API_BASE } from "@/lib/api/client";
import { RequestError } from "@/lib/api/request-error";
import { uuid } from "@/lib/uuid";
import type { ReportSession } from "../report-session";

export type ReportMessage = UIMessage<never, ChatDataParts>;
export type Activity = ChatDataParts["activity"]["label"];

export function useReportChat({
  session,
  saved,
  onDraft,
}: {
  session: ReportSession;
  saved: ChatMessage[];
  onDraft: (draft: CaseDetail) => void;
}) {
  const [activity, setActivity] = useState<Activity | null>(null);
  const [transport] = useState(() => createTransport(session));
  const chat = useChat<ReportMessage>({
    transport,
    messages: saved.map(toUiMessage),
    // The API uses this ID to recognise a repeated message.
    generateId: uuid,
    onData: (part) => {
      if (part.type === "data-draft") onDraft(part.data);
      if (part.type === "data-activity") setActivity(part.data.label);
    },
    onFinish: () => setActivity(null),
  });
  /** After the server added messages by itself, as a voice call does. */
  const showSaved = (messages: ChatMessage[]) => chat.setMessages(messages.map(toUiMessage));
  return { ...chat, activity, showSaved };
}

function createTransport(session: ReportSession) {
  return new DefaultChatTransport<ReportMessage>({
    // The server keeps the history. Only the new message is sent.
    prepareSendMessagesRequest: async ({ messages }) => {
      const message = messages.findLast(({ role }) => role === "user")!;
      return {
        api: `${API_BASE}/conversations/${await session.conversationId()}/chat`,
        body: { message: { id: message.id, text: messageText(message) } },
      };
    },
    fetch: async (input, init) => {
      const response = await fetch(input, init).catch((error: unknown) => {
        if (init?.signal?.aborted) throw error;
        throw new RequestError(0, "Could not reach the server");
      });
      if (!response.ok) throw await RequestError.from(response);
      return response;
    },
  });
}

export function messageText(message: ReportMessage): string {
  return message.parts
    .map((part) => (part.type === "text" ? part.text : ""))
    .join("");
}

function toUiMessage({ id, role, content }: ChatMessage): ReportMessage {
  return {
    id,
    role: role === "CITIZEN" ? "user" : "assistant",
    parts: [{ type: "text", text: content ?? "" }],
  };
}
