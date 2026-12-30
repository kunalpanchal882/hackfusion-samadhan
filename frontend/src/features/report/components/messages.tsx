"use client";

import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { useText } from "@/lib/i18n/text-provider";
import { messageText, type ReportMessage } from "../hooks/use-report-chat";

/** The conversation so far, after a greeting that is never saved. */
export function Messages({ messages }: { messages: ReportMessage[] }) {
  const { text } = useText();
  return (
    <>
      <Bubble from="assistant">{text.report.greeting}</Bubble>
      {messages.map((message) => {
        const content = messageText(message);
        if (!content) return null;
        const from = message.role === "user" ? "user" : "assistant";
        return (
          <Bubble key={message.id} from={from}>
            {content}
          </Bubble>
        );
      })}
    </>
  );
}

function Bubble({ from, children }: { from: "user" | "assistant"; children: string }) {
  const { text } = useText();
  return (
    <Message from={from}>
      <span className="sr-only">
        {from === "user" ? text.report.you : text.report.assistant}
      </span>
      <MessageContent className="text-base">
        {from === "user" ? (
          <p className="whitespace-pre-wrap">{children}</p>
        ) : (
          <MessageResponse>{children}</MessageResponse>
        )}
      </MessageContent>
    </Message>
  );
}
