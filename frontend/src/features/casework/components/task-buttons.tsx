"use client";

import type { DepartmentTask } from "@hackfusion/shared";
import { ActionButton } from "@/components/forms/action-button";
import { ActionDialog, QUIET_BUTTON } from "@/components/forms/action-dialog";
import { NoteField } from "@/components/forms/note-field";
import type { Option } from "@/components/forms/choice";
import { SelectField } from "@/components/forms/select-field";
import { useText } from "@/lib/i18n/text-provider";
import { addProgress, assignTask, completeTask, startTask } from "../actions";
import { MoveTask } from "./move-task";

/** What a person can do with one task now. One button is outlined, the rest are quiet. */
export function TaskButtons({
  task,
  departments,
  officers,
}: {
  task: Pick<DepartmentTask, "id" | "status" | "canStart"> & {
    departmentId: string;
    officerId: string | null;
    canMove: boolean;
  };
  departments: Option[];
  /** Empty for people who cannot assign. */
  officers: Option[];
}) {
  const { text } = useText();
  const { task: words, case: caseWords } = text.staff;
  const { id } = task;
  return (
    <div className="flex flex-wrap items-center gap-x-1 gap-y-2">
      {task.canStart && (
        <ActionButton
          label={words.start}
          variant="outline"
          size="compact"
          action={() => startTask(id)}
        />
      )}
      {task.status === "IN_PROGRESS" && (
        <>
          <ActionDialog
            label={words.complete}
            description={words.completeText}
            button={{ variant: "outline", size: "compact" }}
            onSubmit={(form) => completeTask(id, String(form.get("note")))}
          >
            <NoteField label={caseWords.note} maxLength={1000} />
          </ActionDialog>
          <ActionDialog
            label={words.progress}
            button={QUIET_BUTTON}
            onSubmit={(form) => addProgress(id, String(form.get("note")))}
          >
            <NoteField label={caseWords.note} maxLength={1000} />
          </ActionDialog>
        </>
      )}
      {officers.length > 0 && (
        <ActionDialog
          label={words.assign}
          button={QUIET_BUTTON}
          onSubmit={(form) => assignTask(id, String(form.get("officerId")))}
        >
          <SelectField
            label={words.officer}
            name="officerId"
            required
            empty={text.common.choose}
            defaultValue={task.officerId ?? ""}
            options={officers}
          />
        </ActionDialog>
      )}
      {task.canMove && (
        <MoveTask
          taskId={id}
          departments={departments.filter(({ value }) => value !== task.departmentId)}
        />
      )}
    </div>
  );
}
