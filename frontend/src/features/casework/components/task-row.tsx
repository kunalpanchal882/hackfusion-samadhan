import type { DepartmentTask } from "@hackfusion/shared";
import { CaseHint } from "@/components/case-hint";
import { CaseRowLink, type ListPlace } from "@/components/case-row-link";
import { Deadline } from "@/components/deadline";
import { fill } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { TaskStatus } from "./task-status";

/** One piece of work, with enough of the case to choose what to do next. */
export async function TaskRow({ task, list }: { task: DepartmentTask; list: ListPlace }) {
  const { text, language } = await getText();
  const { task: words } = text.staff;
  return (
    <CaseRowLink caseId={task.grievanceId} list={list}>
      <span className="flex items-start justify-between gap-3">
        <span className="font-semibold">{policyText(task.title, language)}</span>
        <TaskStatus task={task} />
      </span>
      <CaseHint {...task.case} priority={task.priority} />
      {task.waitingOn.length > 0 && (
        <span className="text-sm">
          {fill(words.waitsFor, {
            tasks: task.waitingOn.map(({ title }) => policyText(title, language)).join(", "),
          })}
        </span>
      )}
      <span className="flex flex-wrap justify-between gap-x-3 text-sm">
        <Deadline dueAt={task.dueAt} overdue={task.overdue} />
        <span className="text-muted-foreground">
          {task.responsible?.name ?? words.unassigned} ·{" "}
          <span className="whitespace-nowrap">{task.reference}</span>
        </span>
      </span>
    </CaseRowLink>
  );
}
