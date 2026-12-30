"use client";

import { DecideDialogs } from "@/components/forms/decide-dialogs";
import { useText } from "@/lib/i18n/text-provider";
import { castVote } from "../actions";

export function CastVote({ voteId }: { voteId: string }) {
  const { reveal } = useText().text.staff;
  return (
    <DecideDialogs
      approve={reveal.yes}
      reject={reveal.no}
      onDecide={(approve, reason) => castVote(voteId, approve, reason)}
    />
  );
}
