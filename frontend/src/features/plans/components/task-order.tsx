"use client";

import { type Priority, prioritySchema } from "@hackfusion/shared";
import { SelectField } from "@/components/forms/select-field";
import { fill, joinNames } from "@/lib/i18n/language";
import { useText } from "@/lib/i18n/text-provider";

export interface OrderedTask {
  id: string;
  title: string;
  priority: Priority;
  /** Open tasks that must finish first. */
  waitsFor: string[];
  started: boolean;
}

/** How urgent one task is, and when it starts. */
export function TaskOrder({ task, tasks }: { task: OrderedTask; tasks: OrderedTask[] }) {
  const { text, language } = useText();
  const { plan, case: words } = text.staff;
  const titleOf = (id: string) => tasks.find((other) => other.id === id)?.title ?? "";
  const after = (ids: string[]) => ({
    value: ids.join(","),
    label: fill(plan.after, { tasks: joinNames(ids.map(titleOf), language) }),
  });
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{task.title}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectField
          label={words.priority}
          name={`priority-${task.id}`}
          defaultValue={task.priority}
          required
          options={prioritySchema.options.map((value) => ({
            value,
            label: words.priorities[value],
          }))}
        />
        {!task.started && (
          <SelectField
            label={plan.starts}
            name={`after-${task.id}`}
            defaultValue={task.waitsFor.join(",")}
            empty={plan.atOnce}
            options={[
              ...tasks.filter(({ id }) => id !== task.id).map(({ id }) => after([id])),
              // One field cannot build a longer list, but it keeps the one that is there.
              ...(task.waitsFor.length > 1 ? [after(task.waitsFor)] : []),
            ]}
          />
        )}
      </div>
    </fieldset>
  );
}
