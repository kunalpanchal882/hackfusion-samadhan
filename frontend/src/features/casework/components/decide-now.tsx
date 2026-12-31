import type { EscalatedCase } from "@hackfusion/shared";
import { ScaleIcon } from "lucide-react";
import { CaseRowLink, type ListPlace } from "@/components/case-row-link";
import { DataTable } from "@/components/data-table";
import { TableCell, TableRow } from "@/components/ui/table";
import { Deadline } from "@/components/deadline";
import { MoreDetails } from "@/components/more-details";
import { fill, formatDate } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { dueOf } from "../decision-queue";
import { getCategories, getDepartments } from "../queries";

const SHOWN = 4;

/** Cases that wait for a senior officer, each with the reason. The most urgent is first. */
export async function DecideNow({
  cases: items,
  list,
}: {
  cases: EscalatedCase[];
  list: ListPlace;
}) {
  if (!items.length) return null;
  const [{ text, language }, categories, departments] = await Promise.all([
    getText(),
    getCategories(),
    getDepartments(),
  ]);
  const { today } = text.staff;

  const row = (item: EscalatedCase) => {
    const category = categories.find(({ id }) => id === item.categoryId);
    const department = departments.find(({ id }) => id === item.departmentId);
    const due = dueOf(item);
    return (
      <TableRow key={item.id}>
        <TableCell>
          <CaseRowLink compact caseId={item.id} list={list}>
            <span className="font-semibold text-link">
              {category ? policyText(category.subcategory, language) : text.cases.untitled}
            </span>
            <span className="text-xs text-muted-foreground">
              {[item.reference, department && policyText(department.name, language)].filter(Boolean).join(" · ")}
            </span>
          </CaseRowLink>
        </TableCell>
        <TableCell>
          {item.attentionReason && <p className="font-medium">{policyText(item.attentionReason, language)}</p>}
          {item.priority && <p className="text-xs text-muted-foreground">{today.casePriority} · {text.staff.case.priorities[item.priority]}</p>}
          {item.escalationDueAt ? (
            <p className="mt-1 text-xs font-semibold text-link">
              {fill(today.reviewBy, { date: formatDate(item.escalationDueAt, language, true) })}
            </p>
          ) : due && <Deadline dueAt={due} overdue={item.overdue} className="mt-1 text-xs" />}
        </TableCell>
      </TableRow>
    );
  };
  const table = (rows: EscalatedCase[]) => (
    <DataTable label={today.decide} columns={[
      { label: text.staff.today.related, className: "w-[48%]" },
      { label: text.staff.case.actions },
    ]}>{rows.map(row)}</DataTable>
  );
  const more = items.slice(SHOWN);
  return (
    <section className="grid min-w-0 gap-2">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <ScaleIcon aria-hidden="true" className="size-5 text-primary" />
        {today.decide} <span className="text-sm text-muted-foreground">{items.length}</span>
      </h2>
      <p className="text-sm text-muted-foreground">{today.decideText}</p>
      {table(items.slice(0, SHOWN))}
      {more.length > 0 && (
        <MoreDetails
          label={fill(today.showAll, { count: String(items.length) })}
          open={more.some(({ id }) => id === list.openCase) || undefined}
        >
          {table(more)}
        </MoreDetails>
      )}
    </section>
  );
}
