import type { DepartmentTask } from "@hackfusion/shared";
import { CaseRowLink, type ListPlace } from "@/components/case-row-link";
import { Deadline } from "@/components/deadline";
import { fill } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { TaskStatus } from "./task-status";

/** One piece of work. Its buttons are in the case it opens. */
export async function TaskRow({ task, list }: { task: DepartmentTask; list: ListPlace }) {
  const { text, language } = await getText();
  const { task: words } = text.staff;
  return (
    <CaseRowLink caseId={task.grievanceId} list={list}>
      <span className="flex items-start justify-between gap-3">
        <span className="font-semibold">{policyText(task.title, language)}</span>
        <TaskStatus task={task} />
      </span>
      <span className="text-sm text-muted-foreground">
        {[task.reference, task.responsible?.name ?? words.unassigned]
          .filter(Boolean)
          .join(" · ")}
      </span>
      <Deadline dueAt={task.dueAt} overdue={task.overdue} className="text-sm" />
      {task.waitingOn.length > 0 && (
        <span className="text-sm text-muted-foreground">
          {fill(words.waitsFor, {
            tasks: task.waitingOn.map(({ title }) => policyText(title, language)).join(", "),
          })}
        </span>
      )}
    </CaseRowLink>
  );
}
