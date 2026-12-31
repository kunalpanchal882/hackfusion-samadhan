"use client";

import type { DepartmentTask } from "@hackfusion/shared";
import { ActionButton } from "@/components/forms/action-button";
import { ActionDialog } from "@/components/forms/action-dialog";
import { NoteField } from "@/components/forms/note-field";
import { useText } from "@/lib/i18n/text-provider";
import { completeTask, startTask } from "../actions";

/** The one button that moves a task forward: start it, or finish it. */
export function TaskStep({
  task: { id, status, canStart, title },
  quiet = false,
  inSummary = false,
}: {
  quiet?: boolean;
  inSummary?: boolean;
  task: Pick<DepartmentTask, "id" | "status" | "canStart" | "title">;
}) {
  const { task: words, case: caseWords, today } = useText().text.staff;
  const variant = quiet ? "secondary" : "default";
  if (canStart) {
    return <ActionButton label={words.start} variant={variant} size="compact" action={() => startTask(id)} />;
  }
  if (status !== "IN_PROGRESS") return null;
  return (
    <ActionDialog
      label={words.complete}
      title={`${words.complete} · ${title}`}
      triggerLabel={inSummary ? `${words.complete} · ${title}` : undefined}
      description={[words.completeText, today.taskNote].join(" ")}
      button={{ size: "compact", variant }}
      onSubmit={(form) => completeTask(id, String(form.get("note")))}
    >
      <NoteField label={caseWords.note} maxLength={1000} />
    </ActionDialog>
  );
}
