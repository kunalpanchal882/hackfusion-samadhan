"use client";

import { FormError } from "@/components/forms/form-error";
import { LinkButton } from "@/components/link-button";
import { useText } from "@/lib/i18n/text-provider";
import type { VoiceMode } from "../hooks/use-voice-mode";

/** Why there is no voice conversation, and what to do about it. */
export function VoiceProblem({ voice: { problem, error } }: { voice: VoiceMode }) {
  const { text } = useText();
  if (problem === "signIn") {
    return (
      <div className="grid justify-items-start gap-3">
        <p className="text-sm">{text.voice.signIn}</p>
        <LinkButton href={{ pathname: "/sign-in", query: { next: "/report" } }}>
          {text.nav.signIn}
        </LinkButton>
      </div>
    );
  }
  return (
    <>
      {problem && (
        <p role="alert" className="text-sm text-destructive">
          {text.voice.problems[problem]}
        </p>
      )}
      <FormError error={error} />
    </>
  );
}
