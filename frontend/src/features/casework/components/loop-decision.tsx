"use client";

import { ActionDialog } from "@/components/forms/action-dialog";
import { NoteField } from "@/components/forms/note-field";
import type { Option } from "@/components/forms/choice";
import { SelectField } from "@/components/forms/select-field";
import { useText } from "@/lib/i18n/text-provider";
import { decideLoop } from "../actions";

/** A senior officer settles which department does the work. */
export function LoopDecision({
  taskId,
  departments,
}: {
  taskId: string;
  departments: Option[];
}) {
  const { text } = useText();
  const { staff } = text;
  return (
    <ActionDialog
      label={staff.task.decide}
      description={staff.today.stoppedText}
      button={{ variant: "outline", size: "compact" }}
      onSubmit={(form) =>
        decideLoop(taskId, String(form.get("departmentId")), String(form.get("note")))
      }
    >
      <SelectField
        label={staff.admin.department}
        name="departmentId"
        required
        empty={text.common.choose}
        options={departments}
      />
      <NoteField label={staff.case.reason} />
    </ActionDialog>
  );
}
