import { useState } from "react";
import { useAction } from "@/hooks/use-action";
import type { ReportSession } from "../report-session";
import type { VoiceProblem } from "./use-voice-call";

/** Opens and closes the spoken conversation of a report. */
export function useVoiceMode({
  session,
  signedIn,
}: {
  session: ReportSession;
  signedIn: boolean;
}) {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [problem, setProblem] = useState<VoiceProblem | "signIn" | null>(null);
  const { run, pending, error } = useAction();

  function open() {
    // The API gives calls to signed-in citizens only.
    setProblem(signedIn ? null : "signIn");
    if (signedIn) run(async () => setConversationId(await session.conversationId()));
  }

  function close(reason: VoiceProblem | null) {
    setConversationId(null);
    setProblem(reason);
  }

  return { conversationId, problem, pending, error, open, close };
}

export type VoiceMode = ReturnType<typeof useVoiceMode>;
