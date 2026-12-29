import type { CaseDetail } from "@hackfusion/shared";
import { PhoneIcon } from "lucide-react";
import { fill, formatDate } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";
import { type CaseDuty, dutyOn } from "../case-duty";
import { getCategories } from "../queries";
import type { Viewer } from "../task-access";
import { CaseActions } from "./case-actions";

/** By when, who, and what to do next. */
export async function CaseDesk({
  item,
  viewer,
  tasksDone,
}: {
  item: CaseDetail;
  viewer: Viewer;
  tasksDone: boolean;
}) {
  const [{ text, language }, categories] = await Promise.all([getText(), getCategories()]);
  const { case: words } = text.staff;
  const duty = dutyOn(viewer, item);
  const running = duty !== "waiting" && duty !== "finished";
  const department = item.department ? policyText(item.department.name, language) : "";
  const { citizen, officer, escalationOwner, attentionReason } = item.staff ?? {};
  const why: Partial<Record<CaseDuty, string>> = {
    waiting: words.waitCitizen,
    finished: words.finished,
    otherDepartment: fill(words.notLead, { department }),
    otherOfficer: words.otherOfficer,
  };
  const people: [string, string | null | undefined][] = [
    [text.cases.department, department],
    [words.priority, item.priority && words.priorities[item.priority]],
    [words.officer, officer?.name ?? words.noOfficer],
    [words.escalatedTo, escalationOwner?.name],
    [words.citizen, item.identityProtected ? words.hidden : citizen?.name],
  ];
  return (
    <section
      aria-label={words.actions}
      className="grid gap-5 rounded-2xl bg-card shadow-soft p-5 md:p-6"
    >
      {running && item.dueAt && (
        <p className={cn("text-xl font-medium", item.overdue && "text-destructive")}>
          {fill(item.overdue ? text.cases.overdue : text.cases.dueBy, {
            date: formatDate(item.dueAt, language),
          })}
        </p>
      )}
      {attentionReason && <p className="rounded-lg bg-muted p-3 text-sm">{attentionReason}</p>}
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
        {people
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="font-medium break-words">{value}</dd>
            </div>
          ))}
      </dl>
      {!item.identityProtected && citizen?.phone && (
        <a
          href={`tel:${citizen.phone}`}
          className="-my-2 flex min-h-11 w-fit items-center gap-2 font-medium text-primary underline underline-offset-4"
        >
          <PhoneIcon className="size-4" aria-hidden="true" />
          {citizen.phone}
        </a>
      )}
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
    </section>
  );
}
