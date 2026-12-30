"use client";

import { ActionDialog, QUIET_BUTTON } from "@/components/forms/action-dialog";
import { NoteField } from "@/components/forms/note-field";
import type { Option } from "@/components/forms/choice";
import { SelectField } from "@/components/forms/select-field";
import { useText } from "@/lib/i18n/text-provider";
import { requestTransfer } from "../actions";

export function MoveTask({ taskId, departments }: { taskId: string; departments: Option[] }) {
  const { text } = useText();
  const { task, admin, case: caseWords } = text.staff;
  return (
    <ActionDialog
      label={task.transfer}
      description={task.transferText}
      button={QUIET_BUTTON}
      onSubmit={(form) =>
        requestTransfer(taskId, String(form.get("departmentId")), String(form.get("note")))
      }
    >
      <SelectField
        label={admin.department}
        name="departmentId"
        required
        empty={text.common.choose}
        options={departments}
      />
      <NoteField label={caseWords.reason} />
    </ActionDialog>
  );
}
