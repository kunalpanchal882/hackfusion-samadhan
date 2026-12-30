import type { CaseTasks as Tasks, DepartmentTask } from "@hackfusion/shared";
import type { ReactNode } from "react";
import { Deadline } from "@/components/deadline";
import { PriorityLabel } from "@/components/priority-label";
import { fill } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { getCategories } from "../queries";
import type { Viewer } from "../task-access";
import { AddTask } from "./add-task";
import { TaskActions } from "./task-actions";
import { TaskStatus } from "./task-status";

/** The work of every department on this case, in one list. */
export async function CaseTasks({
  caseId,
  tasks,
  viewer,
  canSplit,
  children,
}: {
  caseId: string;
  tasks: Tasks["tasks"];
  viewer: Viewer;
  canSplit: boolean;
  /** What the departments have to settle about these tasks. */
  children?: ReactNode;
}) {
  const [{ text, language }, categories] = await Promise.all([getText(), getCategories()]);
  const { task: words } = text.staff;

  const detailsOf = (task: DepartmentTask) =>
    [
      policyText(task.department.name, language),
      task.responsible?.name ?? words.unassigned,
      !task.required && words.optional,
    ]
      .filter(Boolean)
      .join(" · ");

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-medium">{words.title}</h2>
        {canSplit && (
          <AddTask
            caseId={caseId}
            categories={categories}
            existing={tasks
              .filter(({ status }) => status === "PENDING" || status === "IN_PROGRESS")
              .map(({ id, title }) => ({ value: id, label: policyText(title, language) }))}
          />
        )}
      </div>
      <div className="mt-4 divide-y rounded-2xl bg-card shadow-soft">
        <ul className="divide-y">
        {tasks.map((task) => (
          <li key={task.id} className="grid gap-3 p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold">{policyText(task.title, language)}</h3>
                <p className="mt-0.5 text-sm text-muted-foreground">{detailsOf(task)}</p>
                {(task.status === "PENDING" || task.status === "IN_PROGRESS") && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                    {task.priority && <PriorityLabel priority={task.priority} />}
                    <Deadline dueAt={task.dueAt} overdue={task.overdue} />
                  </div>
                )}
              </div>
              <TaskStatus task={task} />
            </div>
            {task.waitingOn.length > 0 && (
              <p className="text-sm text-muted-foreground">
                {fill(words.waitsFor, {
                  tasks: task.waitingOn
                    .map(({ title }) => policyText(title, language))
                    .join(", "),
                })}
              </p>
            )}
            <TaskActions task={task} viewer={viewer} />
          </li>
        ))}
        </ul>
        {children}
      </div>
    </section>
  );
}
