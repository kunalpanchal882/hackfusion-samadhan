"use client";

import type { CaseDetail, ChatMessage } from "@hackfusion/shared";
import dynamic from "next/dynamic";
import { useEffect, useEffectEvent } from "react";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { FormError } from "@/components/forms/form-error";
import { Button } from "@/components/ui/button";
import { useText } from "@/lib/i18n/text-provider";
import { useReportChat } from "../hooks/use-report-chat";
import { useServerChanges } from "../hooks/use-server-changes";
import { useUpload } from "../hooks/use-upload";
import { useVoiceMode } from "../hooks/use-voice-mode";
import { takeReport } from "../pending-report";
import type { ReportSession } from "../report-session";
import { AttachedFiles } from "./attached-files";
import { Composer } from "./composer";
import { Messages } from "./messages";
import { UploadProblem } from "./upload-problem";
import { VoiceProblem } from "./voice-problem";

// Most citizens type. Only a voice conversation needs this code.
const VoiceCall = dynamic(() => import("./voice-call").then((file) => file.VoiceCall), {
  ssr: false,
});

export function ChatPane({
  session,
  draft,
  saved,
  starter,
  signedIn,
  onDraft,
}: {
  session: ReportSession;
  draft: CaseDetail | null;
  saved: ChatMessage[];
  starter: string;
  signedIn: boolean;
  onDraft: (draft: CaseDetail) => void;
}) {
  const { text } = useText();
  const { messages, status, error, activity, sendMessage, regenerate, showSaved } =
    useReportChat({ session, saved, onDraft });
  const busy = status === "submitted" || status === "streaming";
  const upload = useUpload({
    getDraft: async () => draft ?? session.save(null, {}),
    onChange: onDraft,
  });

  useServerChanges(session, (current) => {
    if (!busy) showSaved(current.messages);
    if (current.draft) onDraft(current.draft);
  });
  const voice = useVoiceMode({ session, signedIn });

  // Continues what was started on the home page. The photos go first, so both use one draft.
  const start = useEffectEvent(async () => {
    const report = takeReport(session.chat);
    if (!report) return;
    await upload.upload(report.files);
    if (report.text) await sendMessage({ text: report.text });
    if (report.voice) voice.open();
  });
  useEffect(() => void start(), []);

  return (
    <>
      <Conversation className="min-h-0" aria-label={text.report.chatTab}>
        <ConversationContent className="mx-auto w-full max-w-3xl gap-6 md:p-6 md:pt-8">
          <Messages messages={messages} />
          {busy && (
            <Shimmer className="text-sm text-muted-foreground">
              {activity ? text.report.activity[activity] : text.report.replying}
            </Shimmer>
          )}
          {upload.pending && (
            <Shimmer className="text-sm text-muted-foreground">{text.report.addingFiles}</Shimmer>
          )}
          <AttachedFiles draft={draft} onChange={onDraft} />
          <UploadProblem upload={upload} />
          <VoiceProblem voice={voice} />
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
      {voice.conversationId ? (
        <VoiceCall conversationId={voice.conversationId} onEnd={voice.close} />
      ) : (
        <Composer
          starter={starter}
          busy={busy || upload.pending || voice.pending}
          onFiles={(files) => void upload.upload(files)}
          onVoice={voice.open}
          onSend={(value) => void sendMessage({ text: value })}
        />
      )}
    </>
  );
}
