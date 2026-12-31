import type { CaseTasks as Tasks, DepartmentTask } from "@hackfusion/shared";
import { ClipboardListIcon, GitBranchIcon } from "lucide-react";
import { DataTable } from "@/components/data-table";
import { TableCell, TableRow } from "@/components/ui/table";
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
  const { task: words, today } = text.staff;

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
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <ClipboardListIcon className="size-5 text-primary" aria-hidden="true" />{words.title}
        </h2>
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
      <div className="mt-3 grid gap-3">
        {tasks.length > 0 && (
          <DataTable label={words.title} columns={[
            { label: words.title, className: "w-[56%]" },
            { label: text.cases.statusHeading },
          ]}>
            {tasks.map((task) => (
              <TableRow key={task.id}>
                <TableCell>
                  <p className="font-semibold">{policyText(task.title, language)}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{detailsOf(task)}</p>
                  {task.waitingOn.length > 0 && (
                    <p className="mt-2 flex items-start gap-1.5 text-xs text-muted-foreground">
                      <GitBranchIcon className="size-4 shrink-0 text-primary" aria-hidden="true" />
                      {fill(words.waitsFor, {
                        tasks: task.waitingOn.map(({ title }) => policyText(title, language)).join(", "),
                      })}
                    </p>
                  )}
                </TableCell>
                <TableCell>
                  <TaskProgress task={task} viewer={viewer} priorityLabel={today.taskPriority} />
                </TableCell>
              </TableRow>
            ))}
          </DataTable>
        )}
        {children && <div className="rounded-2xl border border-primary/10 bg-card shadow-soft">{children}</div>}
      </div>
    </section>
  );
}

function TaskProgress({ task, viewer, priorityLabel }: {
  task: DepartmentTask;
  viewer: Viewer;
  priorityLabel: string;
}) {
  const active = task.status === "PENDING" || task.status === "IN_PROGRESS";
  return (
    <div className="grid justify-items-start gap-2">
      <TaskStatus task={task} />
      {active && task.priority && (
        <p className="flex flex-wrap gap-x-1 text-xs">
          <span className="text-muted-foreground">{priorityLabel}</span>
          <PriorityLabel priority={task.priority} />
        </p>
      )}
      {active && <Deadline dueAt={task.dueAt} overdue={task.overdue} className="text-xs" />}
      <TaskActions task={task} viewer={viewer} />
    </div>
  );
}
