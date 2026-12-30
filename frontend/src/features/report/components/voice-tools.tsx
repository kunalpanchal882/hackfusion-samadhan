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
        className="px-2.5"
        disabled={busy}
        onClick={onVoice}
        aria-label={text.voice.start}
        title={text.voice.start}
      >
        <AudioLinesIcon className="size-5" aria-hidden="true" />
        {/* Small phones have room for one of the two labels. */}
        <span className="@max-xs:sr-only">{text.voice.short}</span>
      </Button>
    </>
  );
}
