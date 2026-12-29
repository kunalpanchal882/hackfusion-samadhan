import type { DepartmentTask } from "@hackfusion/shared";
import Link from "next/link";
import { Deadline } from "@/components/deadline";
import { fill } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import type { Viewer } from "../task-access";
import { TaskActions } from "./task-actions";
import { TaskStatus } from "./task-status";

/** One piece of work, like a reservation on a host's Today page. */
export async function TaskCard({ task, viewer }: { task: DepartmentTask; viewer: Viewer }) {
  const { text, language } = await getText();
  const { task: words } = text.staff;
  return (
    <article className="flex h-full flex-col gap-4 rounded-xl border p-5 transition-shadow duration-200 ease-standard hover:shadow-raised">
      <div className="flex items-start justify-between gap-3">
        <TaskStatus task={task} />
        <Deadline
          dueAt={task.dueAt}
          overdue={task.overdue}
          className="pt-1.5 text-right text-xs"
        />
      </div>
      <Link href={`/work/cases/${task.grievanceId}`} className="group">
        <h3 className="text-lg font-semibold group-hover:underline group-hover:underline-offset-4">
          {policyText(task.title, language)}
        </h3>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {[task.reference, policyText(task.department.name, language)]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </Link>
      <p className="text-sm">
        {task.responsible?.name ?? words.unassigned}
        {task.waitingOn.length > 0 && (
          <span className="mt-1 block text-muted-foreground">
            {fill(words.waitsFor, {
              tasks: task.waitingOn.map(({ title }) => policyText(title, language)).join(", "),
            })}
          </span>
        )}
      </p>
      <div className="mt-auto">
        <TaskActions task={task} viewer={viewer} />
      </div>
    </article>
  );
}
