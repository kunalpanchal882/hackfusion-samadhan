"use client";

import { MicIcon, MicOffIcon, PhoneOffIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useText } from "@/lib/i18n/text-provider";
import { cn } from "@/lib/utils";
import { useVoiceCall, type VoiceProblem } from "../hooks/use-voice-call";

/** Takes the place of the message bar while the citizen talks with the assistant. */
export function VoiceCall({
  conversationId,
  onEnd,
}: {
  conversationId: string;
  onEnd: (problem: VoiceProblem | null) => void;
}) {
  const { text } = useText();
  const { phase, caption, end, toggleMute } = useVoiceCall({ conversationId, onEnd });
  const muted = phase === "muted";
  const live = phase === "listening" || phase === "speaking";
  return (
    <section
      aria-label={text.voice.title}
      className="m-3 grid shrink-0 gap-4 rounded-3xl bg-card p-4 shadow-raised md:m-4"
    >
      <div className="flex items-center gap-4">
        <span className="relative flex size-12 shrink-0 items-center justify-center">
          {live && (
            <span
              aria-hidden="true"
              className={cn(
                "absolute inset-0 rounded-full bg-brand/30 motion-reduce:hidden",
                phase === "speaking" ? "animate-ping" : "animate-pulse",
              )}
            />
          )}
          <span className="relative flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
            {muted ? <MicOffIcon className="size-5" /> : <MicIcon className="size-5" />}
          </span>
        </span>
        <div className="min-w-0 flex-1">
          <p role="status" className="font-medium">
            {text.voice.phases[phase]}
          </p>
          <p className="line-clamp-3 text-sm text-muted-foreground">
            {caption || text.voice.hint}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="outline" onClick={toggleMute} disabled={!live && !muted}>
          {muted ? <MicIcon /> : <MicOffIcon />}
          {muted ? text.voice.unmute : text.voice.mute}
        </Button>
        <Button onClick={end} disabled={phase === "ending"}>
          <PhoneOffIcon />
          {text.voice.end}
        </Button>
      </div>
    </section>
  );
}
