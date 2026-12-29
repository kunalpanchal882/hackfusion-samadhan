"use client";

import { DecideDialogs } from "@/components/forms/decide-dialogs";
import { useText } from "@/lib/i18n/text-provider";
import { decideEvidence } from "../actions";

export function EvidenceDecision({ reviewId }: { reviewId: string }) {
  const { text } = useText();
  return (
    <DecideDialogs
      approve={text.staff.evidence.accept}
      reject={text.staff.evidence.reject}
      onDecide={(accepted, note) => decideEvidence(reviewId, accepted, note)}
    />
  );
}
