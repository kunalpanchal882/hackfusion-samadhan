"use client";

import { MessagesSquareIcon } from "lucide-react";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { useText } from "@/lib/i18n/text-provider";
import { messageText, type ReportMessage } from "../hooks/use-report-chat";

/** Keep the introduction out of an active conversation. */
export function Messages({ messages }: { messages: ReportMessage[] }) {
  const { text } = useText();
  return (
    <>
      {messages.length === 0 && (
        <div className="mx-auto grid max-w-sm justify-items-center gap-3 py-8 text-center md:py-16">
          <span className="grid size-12 place-items-center rounded-2xl bg-card text-primary shadow-soft">
            <MessagesSquareIcon aria-hidden="true" className="size-6" />
          </span>
          <p className="text-xl font-semibold tracking-tight">{text.home.assistant}</p>
          <p className="text-pretty text-muted-foreground">{text.report.greeting}</p>
        </div>
      )}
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
    <Message from={from} className={from === "user" ? "max-w-[85%]" : "max-w-full flex-row items-start gap-3"}>
      {from === "assistant" && (
        <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-card text-primary shadow-soft">
          <MessagesSquareIcon aria-hidden="true" className="size-4" />
        </span>
      )}
      <span className="sr-only">
        {from === "user" ? text.report.you : text.report.assistant}
      </span>
      <MessageContent className="text-base leading-7 wrap-anywhere group-[.is-user]:rounded-2xl group-[.is-user]:rounded-ee-sm group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground group-[.is-assistant]:pt-0.5">
        {from === "user" ? (
          <p className="whitespace-pre-wrap">{children}</p>
        ) : (
          <MessageResponse>{children}</MessageResponse>
        )}
      </MessageContent>
    </Message>
  );
}
