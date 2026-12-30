"use client";

import { ActionDialog } from "@/components/forms/action-dialog";
import { NoteField } from "@/components/forms/note-field";
import { useText } from "@/lib/i18n/text-provider";
import { askForVote } from "../actions";

export function AskForVote({ caseId }: { caseId: string }) {
  const { reveal } = useText().text.staff;
  return (
    <ActionDialog
      label={reveal.ask}
      description={reveal.askText}
      button={{ variant: "outline", className: "justify-self-start" }}
      onSubmit={(form) => askForVote(caseId, String(form.get("note")))}
    >
      <NoteField label={reveal.reason} />
    </ActionDialog>
  );
}
