import type { ReactNode } from "react";
import type { CaseDetail, DepartmentTask } from "@hackfusion/shared";
import { Deadline } from "@/components/deadline";
import { ReviewNotice } from "@/components/review-notice";
import { fill } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { type CaseDuty, dutyOn } from "../case-duty";
import { tasksToFinish } from "../open-tasks";
import { getCategories } from "../queries";
import type { Viewer } from "../task-access";
import { CaseActions } from "./case-actions";
import { CasePeople } from "./case-people";
import { FirstTasks } from "./first-tasks";
import { PhotosLink } from "./photos-link";

/** By when, who, and what to do next. */
export async function CaseDesk({
  item,
  viewer,
  tasks,
  tasksDone,
  beside = false,
  linked,
  children,
}: {
  item: CaseDetail;
  viewer: Viewer;
  tasks: DepartmentTask[];
  tasksDone: boolean;
  /** Open next to a list. */
  beside?: boolean;
  /** Other reports of the same problem. */
  linked?: ReactNode;
  children?: ReactNode;
}) {
  const [{ text, language }, categories] = await Promise.all([getText(), getCategories()]);
  const { case: words } = text.staff;
  const duty = dutyOn(viewer, item);
  const running = duty !== "waiting" && duty !== "finished";
  const department = item.department ? policyText(item.department.name, language) : "";
  const { attentionReason } = item.staff ?? {};
  const remaining = tasksToFinish(tasks, viewer, duty);
  const why: Partial<Record<CaseDuty, string>> = {
    waiting: words.waitCitizen,
    finished: words.finished,
    otherDepartment: fill(words.notLead, { department }),
    otherOfficer: words.otherOfficer,
  };
  return (
    <section aria-label={words.actions} className="grid min-w-0 gap-3 rounded-2xl bg-card p-4 shadow-soft md:p-5">
      <ReviewNotice item={item} forStaff />
      {running && item.dueAt && (
        <div>
          <p className="text-sm text-muted-foreground">{item.escalationDueAt ? text.cases.originalDue : words.promised}</p>
          <Deadline dueAt={item.dueAt} overdue={item.overdue} className="text-xl font-medium" />
        </div>
      )}
      {attentionReason && (
        <p className="rounded-lg bg-muted p-3 text-sm">{policyText(attentionReason, language)}</p>
      )}
      {children}
      <FirstTasks tasks={remaining} viewer={viewer} />
      {duty === "lead" ? (
        <CaseActions
          item={{
            id: item.id,
            status: item.status,
            category: item.category,
            priority: item.priority,
          }}
          categories={categories}
          tasksDone={tasksDone}
        />
      ) : (
        <p className="text-sm">{why[duty]}</p>
      )}
      {linked}
      <PhotosLink item={item} viewer={viewer} beside={beside} />
      <CasePeople item={item} />
    </section>
  );
}
