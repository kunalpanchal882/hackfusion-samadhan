import type { DepartmentTask } from "@hackfusion/shared";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { type Viewer, worksOn } from "../task-access";
import { TaskStatus } from "./task-status";
import { TaskStep } from "./task-step";

/** The tasks that must be finished before the case can be, with the next step of each. */
export async function FirstTasks({
  tasks,
  viewer,
}: {
  tasks: DepartmentTask[];
  viewer: Viewer;
}) {
  const { text, language } = await getText();
  if (tasks.length === 0) return null;
  return (
    <div>
      <h3 className="font-semibold">{text.staff.case.finishTasks}</h3>
      <ul className="mt-2 divide-y">
        {tasks.map((task) => (
          <li key={task.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0 flex-1 basis-40">
              <p className="font-medium">{policyText(task.title, language)}</p>
              <p className="text-sm text-muted-foreground">
                {policyText(task.department.name, language)}
              </p>
            </div>
            {worksOn(viewer, task) && (task.canStart || task.status === "IN_PROGRESS") ? (
              <TaskStep
                task={{ id: task.id, status: task.status, canStart: task.canStart }}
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
