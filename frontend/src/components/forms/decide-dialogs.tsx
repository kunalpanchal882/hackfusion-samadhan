"use client";

import { ActionDialog, QUIET_BUTTON } from "@/components/forms/action-dialog";
import { NoteField } from "@/components/forms/note-field";
import { useText } from "@/lib/i18n/text-provider";

/** Two answers to one question. Both need a reason. */
export function DecideDialogs({
  approve,
  reject,
  onDecide,
}: {
  approve: string;
  reject: string;
  onDecide: (approved: boolean, note: string) => Promise<unknown>;
}) {
  const { text } = useText();
  return (
    <div className="flex flex-wrap gap-2">
      <ActionDialog
        label={approve}
        button={{ variant: "outline", size: "compact" }}
        onSubmit={(form) => onDecide(true, String(form.get("note")))}
      >
        <NoteField label={text.staff.case.note} />
      </ActionDialog>
      <ActionDialog
        label={reject}
        button={QUIET_BUTTON}
        onSubmit={(form) => onDecide(false, String(form.get("note")))}
      >
        <NoteField label={text.staff.case.reason} />
      </ActionDialog>
    </div>
  );
}
