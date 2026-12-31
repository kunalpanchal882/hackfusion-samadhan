import type { DepartmentTask } from "@hackfusion/shared";
import Link from "next/link";
import type { ReactNode } from "react";
import { CaseHint } from "@/components/case-hint";
import { CaseRowLink, type ListPlace } from "@/components/case-row-link";
import { GroupBadge } from "@/components/group-badge";
import { LinkedReports } from "@/components/linked-reports";
import { Deadline } from "@/components/deadline";
import { TableCell, TableRow } from "@/components/ui/table";
import { fill } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { TaskStatus } from "./task-status";

export async function TaskRow({ task, linked = [], list, showOwner, children }: {
  task: DepartmentTask;
  /** The same work for other reports of this problem. */
  linked?: DepartmentTask[];
  list?: ListPlace;
  showOwner: boolean;
  children?: ReactNode;
}) {
  const { text, language } = await getText();
  const { task: words } = text.staff;
  const title = policyText(task.title, language);
  return (
    <TableRow>
      <TableCell>
        {list ? (
          <CaseRowLink compact caseId={task.grievanceId} list={list}>
            <span className="font-semibold text-link">{title}</span>
            <span className="text-xs text-muted-foreground">{task.reference}</span>
          </CaseRowLink>
        ) : (
          <Link href={`/work/cases/${task.grievanceId}`} className="block min-h-11 font-semibold text-link hover:underline">
            {title}
            <span className="block text-xs font-normal text-muted-foreground">
              {task.reference} · {policyText(task.department.name, language)}
            </span>
          </Link>
        )}
        <div className="my-1 empty:hidden"><GroupBadge group={task.case.group} /></div>
        <CaseHint {...task.case} priority={task.priority} priorityLabel={text.staff.today.taskPriority} />
        {(showOwner || !task.responsible) && (
          <p className="mt-1 text-xs text-muted-foreground">
            {task.responsible ? task.responsible.name ?? words.officer : words.unassigned}
          </p>
        )}
        {task.waitingOn.length > 0 && (
          <p className="mt-1 text-xs">
            {fill(words.waitsFor, {
              tasks: task.waitingOn.map(({ title }) => policyText(title, language)).join(", "),
            })}
          </p>
        )}
        <LinkedReports
          reports={linked.map(({ id, grievanceId, reference, dueAt, overdue }) => ({
            key: id,
            caseId: grievanceId,
            reference,
            info: <Deadline dueAt={dueAt} overdue={overdue} />,
          }))}
        />
      </TableCell>
      <TableCell>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 md:grid md:justify-items-start">
          <TaskStatus task={task} />
          <Deadline dueAt={task.dueAt} overdue={task.overdue} className="text-xs" />
          {children}
        </div>
      </TableCell>
    </TableRow>
  );
}
