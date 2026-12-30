import type { EscalatedCase } from "@hackfusion/shared";
import { CaseHint } from "@/components/case-hint";
import { CaseRowLink } from "@/components/case-row-link";
import { Deadline } from "@/components/deadline";
import { MoreDetails } from "@/components/more-details";
import { fill } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { getCategories, getDepartments } from "../queries";

const SHOWN = 4;

const dueOf = ({ escalationDueAt, dueAt }: EscalatedCase) => escalationDueAt ?? dueAt;

/** Cases that wait for a senior officer, each with the reason. The most urgent is first. */
export async function DecideNow({
  cases,
  openCase,
}: {
  cases: EscalatedCase[];
  openCase?: string;
}) {
  const [{ text, language }, categories, departments] = await Promise.all([
    getText(),
    getCategories(),
    getDepartments(),
  ]);
  const { today } = text.staff;
  // A case can be both raised and flagged.
  const items = [...new Map(cases.map((item) => [item.id, item])).values()].toSorted((a, b) =>
    (dueOf(a) ?? "9").localeCompare(dueOf(b) ?? "9"),
  );
  if (items.length === 0) return null;

  const row = (item: EscalatedCase) => {
    const category = categories.find(({ id }) => id === item.categoryId);
    const department = departments.find(({ id }) => id === item.departmentId);
    const due = dueOf(item);
    return (
      <li key={item.id}>
        <CaseRowLink caseId={item.id} list={{ path: "/work", query: {}, openCase }}>
            <span className="font-semibold">
              {category ? policyText(category.subcategory, language) : text.cases.untitled}
            </span>
            {item.attentionReason && (
              <span className="text-sm font-medium">
                {policyText(item.attentionReason, language)}
              </span>
            )}
            <CaseHint {...item} />
            {due && <Deadline dueAt={due} overdue={item.overdue} className="text-sm" />}
            <span className="text-sm text-muted-foreground">
              {department && `${policyText(department.name, language)} · `}
              <span className="whitespace-nowrap">{item.reference}</span>
            </span>
        </CaseRowLink>
      </li>
    );
  };

  const list = "mt-2 divide-y overflow-hidden rounded-2xl bg-card shadow-soft";
  return (
    <section>
      <h2 className="text-xl font-medium">
        {today.decide} <span className="text-muted-foreground">{items.length}</span>
      </h2>
      <p className="mt-1 text-muted-foreground">{today.decideText}</p>
      <ul className={list}>{items.slice(0, SHOWN).map(row)}</ul>
      {items.length > SHOWN && (
        <MoreDetails label={fill(today.showAll, { count: String(items.length) })}>
          <ul className={list}>{items.slice(SHOWN).map(row)}</ul>
        </MoreDetails>
      )}
    </section>
  );
}
