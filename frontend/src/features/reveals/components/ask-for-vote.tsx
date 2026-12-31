"use client";

import { VoteIcon } from "lucide-react";
import { ActionDialog } from "@/components/forms/action-dialog";
import { NoteField } from "@/components/forms/note-field";
import { useText } from "@/lib/i18n/text-provider";
import { askForVote } from "../actions";

export function AskForVote({ caseId }: { caseId: string }) {
  const { reveal } = useText().text.staff;
  return (
    <ActionDialog
      label={reveal.request}
      icon={<VoteIcon aria-hidden="true" />}
      description={reveal.askText}
      button={{ variant: "outline", size: "compact", className: "justify-self-start whitespace-normal" }}
      onSubmit={(form) => askForVote(caseId, String(form.get("note")))}
    >
      <NoteField label={reveal.reason} />
    </ActionDialog>
  );
}
