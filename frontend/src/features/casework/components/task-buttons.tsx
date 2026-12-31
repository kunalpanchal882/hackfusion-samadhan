"use client";

import type { DepartmentTask } from "@hackfusion/shared";
import { ActionDialog, QUIET_BUTTON } from "@/components/forms/action-dialog";
import type { Option } from "@/components/forms/choice";
import { NoteField } from "@/components/forms/note-field";
import { useText } from "@/lib/i18n/text-provider";
import { addProgress } from "../actions";
import { AssignTask } from "./assign-task";
import { MoveTask } from "./move-task";
import { TaskStep } from "./task-step";

/** What a person can do with one task now. The next step is filled, the rest is quiet. */
export function TaskButtons({
  task,
  departments,
  officers,
}: {
  task: Pick<DepartmentTask, "id" | "status" | "canStart" | "title"> & {
    departmentId: string;
    officerId: string | null;
    canMove: boolean;
  };
  departments: Option[];
  /** Empty for people who cannot assign. */
  officers: Option[];
}) {
  const { task: words, case: caseWords } = useText().text.staff;
  const { id } = task;
  return (
    <div className="flex flex-wrap items-center gap-2 [&>button]:min-h-11 [&>button]:h-auto [&>button]:max-w-full [&>button]:whitespace-normal">
      <TaskStep task={task} />
      {task.status === "IN_PROGRESS" && (
        <ActionDialog
          label={words.progress}
          button={QUIET_BUTTON}
          onSubmit={(form) => addProgress(id, String(form.get("note")))}
        >
          <NoteField label={caseWords.note} maxLength={1000} />
        </ActionDialog>
      )}
      {officers.length > 0 && <AssignTask taskId={id} officerId={task.officerId} officers={officers} />}
      {task.canMove && (
        <MoveTask taskId={id} departments={departments.filter(({ value }) => value !== task.departmentId)} />
      )}
    </div>
  );
}
