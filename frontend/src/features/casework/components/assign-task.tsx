"use client";

import { ActionDialog, QUIET_BUTTON } from "@/components/forms/action-dialog";
import type { Option } from "@/components/forms/choice";
import { SelectField } from "@/components/forms/select-field";
import { useText } from "@/lib/i18n/text-provider";
import { assignTask } from "../actions";

/** Gives a task to an officer. The main thing to do while nobody has it. */
export function AssignTask({
  taskId,
  officerId,
  officers,
}: {
  taskId: string;
  officerId: string | null;
  officers: Option[];
}) {
  const { text } = useText();
  const { task: words } = text.staff;
  return (
    <ActionDialog
      label={words.assign}
      button={officerId ? QUIET_BUTTON : { size: "compact" }}
      onSubmit={(form) => assignTask(taskId, String(form.get("officerId")))}
    >
      <SelectField
        label={words.officer}
        name="officerId"
        required
        empty={text.common.choose}
        defaultValue={officerId ?? ""}
        options={officers}
      />
    </ActionDialog>
  );
}
