"use client";

import { AudioLinesIcon } from "lucide-react";
import { addSpoken, VoiceButton } from "@/components/forms/voice-button";
import { Button } from "@/components/ui/button";
import { useText } from "@/lib/i18n/text-provider";

/** Two ways to speak: turn speech into text, or talk with the assistant. */
export function VoiceTools({
  busy,
  onChange,
  onProblem,
  onVoice,
}: {
  busy: boolean;
  onChange: (change: (written: string) => string) => void;
  onProblem: (message: string | null) => void;
  onVoice: () => void;
}) {
  const { text } = useText();
  return (
    <>
      <VoiceButton
        onText={(spoken) => onChange((written) => addSpoken(written, spoken))}
        onProblem={onProblem}
      />
      <Button
        type="button"
        variant="ghost"
        size="compact"
        className="min-w-11 gap-1 px-1 text-xs @xs:px-2 @xs:text-sm"
        disabled={busy}
        onClick={onVoice}
        aria-label={text.voice.start}
        title={text.voice.start}
      >
        <AudioLinesIcon className="size-5 @max-[17rem]:hidden" aria-hidden="true" />
        <span>{text.voice.short}</span>
      </Button>
    </>
  );
}
