"use client";

import { SpeechInput } from "@/components/ai-elements/speech-input";
import { LANGUAGES } from "@/lib/i18n/language";
import { useText } from "@/lib/i18n/text-provider";

/** Turns speech into text in the chosen language. Absent in browsers that cannot do it. */
export function VoiceButton({
  onText,
  onProblem,
}: {
  onText: (spoken: string) => void;
  /** A sentence for the citizen, or null when a new try starts. */
  onProblem: (message: string | null) => void;
}) {
  const { text, language } = useText();
  const problems: Record<string, string | undefined> = {
    // The browser reports this when the citizen stops it.
    aborted: undefined,
    "no-speech": text.voice.nothingHeard,
    "not-allowed": text.voice.problems.blocked,
    "audio-capture": text.voice.problems.noMicrophone,
  };
  return (
    <SpeechInput
      type="button"
      variant="ghost"
      size="compact"
      className="min-w-11 gap-1 px-1 text-xs @xs:px-2 @xs:text-sm"
      lang={LANGUAGES[language].locale}
      label={text.common.speak}
      stopLabel={text.common.stopSpeaking}
      onClickCapture={() => onProblem(null)}
      onTranscriptionChange={(spoken) => onText(spoken.trim())}
      onProblem={(code) => onProblem((code in problems ? problems[code] : text.voice.noDictation) ?? null)}
    />
  );
}

/** Spoken words go after what is already there. */
export const addSpoken = (written: string, spoken: string) =>
  [written.trimEnd(), spoken].filter(Boolean).join(" ");
