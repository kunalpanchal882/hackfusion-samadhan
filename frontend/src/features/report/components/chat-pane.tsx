"use client";

import type { CaseDetail, ChatMessage } from "@hackfusion/shared";
import { useEffect, useEffectEvent } from "react";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { FormError } from "@/components/forms/form-error";
import { Button } from "@/components/ui/button";
import { useText } from "@/lib/i18n/text-provider";
import { messageText, useReportChat } from "../hooks/use-report-chat";
import { useUpload } from "../hooks/use-upload";
import { takeReport } from "../pending-report";
import type { ReportSession } from "../report-session";
import { Composer } from "./composer";
import { UploadProblem } from "./upload-problem";

export function ChatPane({
  session,
  draft,
  saved,
  starter,
  onDraft,
}: {
  session: ReportSession;
  draft: CaseDetail | null;
  saved: ChatMessage[];
  starter: string;
  onDraft: (draft: CaseDetail) => void;
}) {
  const { text } = useText();
  const { messages, status, error, activity, sendMessage, regenerate } =
    useReportChat({ session, saved, onDraft });
  const busy = status === "submitted" || status === "streaming";
  const upload = useUpload({
    getDraft: async () => draft ?? session.save(null, {}),
    onChange: onDraft,
  });

  // Continues what was started on the home page. The photos go first, so both use one draft.
  const start = useEffectEvent(async () => {
    const report = takeReport();
    if (!report) return;
    await upload.upload(report.files);
    if (report.text) await sendMessage({ text: report.text });
  });
  useEffect(() => void start(), []);

  return (
    <>
      <Conversation className="min-h-0" aria-label={text.report.chatTab}>
        <ConversationContent className="gap-6 md:p-6">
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
          {busy && (
            <Shimmer className="text-sm">
              {activity ? text.report.activity[activity] : text.report.replying}
            </Shimmer>
          )}
          {upload.pending && (
            <Shimmer className="text-sm">{text.report.addingPhotos}</Shimmer>
          )}
          <UploadProblem upload={upload} />
          {error && (
            <div className="grid justify-items-start gap-3">
              <p className="text-sm">{text.report.failed}</p>
              <FormError error={error} />
              <Button variant="outline" onClick={() => void regenerate()}>
                {text.common.retry}
              </Button>
            </div>
          )}
        </ConversationContent>
        <ConversationScrollButton aria-label={text.common.more} />
      </Conversation>
      <Composer
        starter={starter}
        busy={busy || upload.pending}
        onPhotos={(files) => void upload.upload(files)}
        onSend={(value) => void sendMessage({ text: value })}
      />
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
