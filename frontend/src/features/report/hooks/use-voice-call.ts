import { openai } from "@ai-sdk/openai";
import { experimental_useRealtime as useRealtime } from "@ai-sdk/react";
import { useEffect, useEffectEvent, useState } from "react";
import { API_BASE } from "@/lib/api/client";

// Only tells the hook which protocol to speak. The server chooses the model and holds the key.
const model = openai.experimental_realtime("gpt-live-1.2", { api: "live" });

const CAPTION_WORDS = 24;

export type VoiceProblem = "blocked" | "noMicrophone" | "failed";
export type VoicePhase = "connecting" | "listening" | "speaking" | "muted" | "ending";

/** One spoken conversation. Starts when it appears on the page and ends when it leaves it. */
export function useVoiceCall({
  conversationId,
  onEnd,
}: {
  conversationId: string;
  onEnd: (problem: VoiceProblem | null) => void;
}) {
  const [muted, setMuted] = useState(false);
  const [started, setStarted] = useState(false);
  const { status, session, connect, close, stopAudioCapture, resumeAudioCapture } =
    useRealtime({
      model,
      api: { session: `${API_BASE}/conversations/${conversationId}/live-session` },
      onError: (error) => {
        // Later errors, such as one lost command, do not end the call.
        if (!started) onEnd(problemOf(error));
      },
    });

  if (status === "connected" && !started) setStarted(true);

  const start = useEffectEvent(() => void connect());
  useEffect(() => {
    // Development mounts everything twice. Waiting keeps the first mount from opening a call.
    const timer = setTimeout(start);
    return () => clearTimeout(timer);
  }, []);

  const finish = useEffectEvent(() => onEnd(status === "error" ? "failed" : null));
  const over = started && (status === "disconnected" || status === "error");
  useEffect(() => {
    if (over) finish();
  }, [over]);

  const caption = lastTurn(session?.transcripts ?? []);
  return {
    caption: caption.text,
    phase: phaseOf(status, muted, caption.speaker),
    end: () => (started ? void close() : onEnd(null)),
    toggleMute: () => {
      if (muted) void resumeAudioCapture();
      else stopAudioCapture();
      setMuted(!muted);
    },
  };
}

function phaseOf(status: string, muted: boolean, speaker: string | null): VoicePhase {
  if (status === "closing") return "ending";
  if (status !== "connected") return "connecting";
  if (muted) return "muted";
  return speaker === "assistant" ? "speaking" : "listening";
}

/** The latest words of the last speaker. A long answer would push them out of sight. */
function lastTurn(pieces: { speaker: string; delta: string }[]) {
  const speaker = pieces.at(-1)?.speaker ?? null;
  const start = pieces.findLastIndex((piece) => piece.speaker !== speaker) + 1;
  const text = pieces.slice(start).map(({ delta }) => delta).join("");
  const words = text.replace(/\s+([,.?!।])/g, "$1").split(" ");
  return { speaker, text: words.slice(-CAPTION_WORDS).join(" ") };
}

function problemOf(error: Error): VoiceProblem {
  if (error.name === "NotAllowedError") return "blocked";
  if (error.name === "NotFoundError" || error.name === "NotReadableError") {
    return "noMicrophone";
  }
  return "failed";
}
