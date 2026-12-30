"use client";

import { type Priority, prioritySchema } from "@hackfusion/shared";
import { ActionDialog, QUIET_BUTTON } from "@/components/forms/action-dialog";
import { NoteField } from "@/components/forms/note-field";
import { useText } from "@/lib/i18n/text-provider";
import { changePlan } from "../actions";
import { type OrderedTask, TaskOrder } from "./task-order";

const idsIn = (value: FormDataEntryValue | null) =>
  String(value ?? "")
    .split(",")
    .filter(Boolean);

/** The lead supervisor suggests another order. A senior officer decides it, with a reason. */
export function ChangeOrder({
  caseId,
  round,
  tasks,
  decides,
  main,
}: {
  caseId: string;
  round: number;
  tasks: OrderedTask[];
  decides: boolean;
  /** The case waits for this decision. */
  main: boolean;
}) {
  const { plan, case: words } = useText().text.staff;
  return (
    <ActionDialog
      label={decides ? plan.decide : plan.change}
      description={decides ? plan.decideText : plan.changeText}
      button={main ? { size: "compact" } : QUIET_BUTTON}
      onSubmit={(form) =>
        changePlan(caseId, {
          round,
          reason: decides ? String(form.get("note")) : undefined,
          tasks: tasks.map(({ id, priority, waitsFor, started }) => ({
            id,
            priority: (prioritySchema.safeParse(form.get(`priority-${id}`)).data ??
              priority) satisfies Priority,
            dependsOn: started ? waitsFor : idsIn(form.get(`after-${id}`)),
          })),
        })
      }
    >
      {tasks.map((task) => (
        <TaskOrder key={task.id} task={task} tasks={tasks} />
      ))}
      {decides && <NoteField label={words.reason} />}
    </ActionDialog>
  );
}
