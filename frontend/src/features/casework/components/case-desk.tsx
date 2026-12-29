import type { CaseDetail } from "@hackfusion/shared";
import { fill, formatDate } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";
import { type CaseDuty, dutyOn } from "../case-duty";
import { getCategories } from "../queries";
import type { Viewer } from "../task-access";
import { CaseActions } from "./case-actions";

/** The card beside a case, like the booking card beside a home: when, who, and what next. */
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
      className="grid gap-5 rounded-xl border p-5 shadow-raised md:p-6"
    >
      {running && item.dueAt && (
        <p className={cn("text-xl font-semibold", item.overdue && "text-destructive")}>
          {fill(item.overdue ? text.cases.overdue : text.cases.dueBy, {
            date: formatDate(item.dueAt, language),
          })}
        </p>
      )}
      {attentionReason && <p className="rounded-lg bg-muted p-3 text-sm">{attentionReason}</p>}
      <dl className="divide-y rounded-lg border">
        {people
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label} className="px-3 py-2.5">
              <dt className="text-xs font-semibold">{label}</dt>
              <dd className="text-sm break-words">{value}</dd>
            </div>
          ))}
        {!item.identityProtected && citizen?.phone && (
          <a
            href={`tel:${citizen.phone}`}
            className="flex min-h-11 items-center px-3 text-sm font-medium underline underline-offset-4"
          >
            {citizen.phone}
          </a>
        )}
      </dl>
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
