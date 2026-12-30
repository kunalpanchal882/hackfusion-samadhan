"use client";

import type { DepartmentTask } from "@hackfusion/shared";
import { ActionButton } from "@/components/forms/action-button";
import { ActionDialog } from "@/components/forms/action-dialog";
import { NoteField } from "@/components/forms/note-field";
import { useText } from "@/lib/i18n/text-provider";
import { completeTask, startTask } from "../actions";

/** The one button that moves a task forward: start it, or finish it. */
export function TaskStep({
  task: { id, status, canStart },
}: {
  task: Pick<DepartmentTask, "id" | "status" | "canStart">;
}) {
  const { task: words, case: caseWords } = useText().text.staff;
  if (canStart) {
    return <ActionButton label={words.start} size="compact" action={() => startTask(id)} />;
  }
  if (status !== "IN_PROGRESS") return null;
  return (
    <ActionDialog
      label={words.complete}
      description={words.completeText}
      button={{ size: "compact" }}
      onSubmit={(form) => completeTask(id, String(form.get("note")))}
    >
      <NoteField label={caseWords.note} maxLength={1000} />
    </ActionDialog>
  );
}
