import type { DepartmentTask } from "@hackfusion/shared";
import { ListChecksIcon } from "lucide-react";
import { fill } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { type Viewer, worksOn } from "../task-access";
import { TaskStatus } from "./task-status";
import { TaskStep } from "./task-step";

/** The tasks that must be finished before the case can be, with the next step of each. */
export async function FirstTasks({ tasks, viewer }: { tasks: DepartmentTask[]; viewer: Viewer }) {
  const { text, language } = await getText();
  if (tasks.length === 0) return null;
  return (
    <div>
      <h3 className="flex items-center gap-2 font-semibold">
        <ListChecksIcon className="size-5 shrink-0 text-primary" aria-hidden="true" />
        {text.staff.case.finishTasks}
      </h3>
      <ul className="mt-2 divide-y">
        {tasks.map((task) => (
          <li key={task.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0 flex-1 basis-40">
              <p className="font-medium">{policyText(task.title, language)}</p>
              <p className="text-sm text-muted-foreground">
                {[policyText(task.department.name, language), task.responsible?.name].filter(Boolean).join(" · ")}
              </p>
              {task.waitingOn.length > 0 && (
                <p className="mt-1 text-sm text-warning">
                  {fill(text.staff.task.waitsFor, {
                    tasks: task.waitingOn.map(({ title }) => policyText(title, language)).join(", "),
                  })}
                </p>
              )}
            </div>
            {worksOn(viewer, task) && (task.canStart || task.status === "IN_PROGRESS") ? (
              <TaskStep
                inSummary
                quiet={tasks.length > 1}
                task={{
                  id: task.id,
                  title: policyText(task.title, language),
                  status: task.status,
                  canStart: task.canStart,
                }}
              />
            ) : (
              <TaskStatus task={task} />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
