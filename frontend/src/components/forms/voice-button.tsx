"use client";

import { SpeechInput } from "@/components/ai-elements/speech-input";
import { LANGUAGES } from "@/lib/i18n/language";
import { useText } from "@/lib/i18n/text-provider";

/** Turns speech into text in the chosen language. Absent in browsers that cannot do it. */
export function VoiceButton({ onText }: { onText: (spoken: string) => void }) {
  const { text, language } = useText();
  return (
    <SpeechInput
      type="button"
      variant="ghost"
      size="compact"
      lang={LANGUAGES[language].locale}
      label={text.common.speak}
      stopLabel={text.common.stopSpeaking}
      onTranscriptionChange={(spoken) => onText(spoken.trim())}
    />
  );
}

/** Spoken words go after what is already there. */
export const addSpoken = (written: string, spoken: string) =>
  [written.trimEnd(), spoken].filter(Boolean).join(" ");
