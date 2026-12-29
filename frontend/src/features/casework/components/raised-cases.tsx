import type { EscalatedCase } from "@hackfusion/shared";
import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { formatDate } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { getCategories, getDepartments } from "../queries";

/** Cases that need a senior officer, as rows that open the case. */
export async function RaisedCases({ title, items }: { title: string; items: EscalatedCase[] }) {
  const [{ text, language }, categories, departments] = await Promise.all([
    getText(),
    getCategories(),
    getDepartments(),
  ]);
  if (items.length === 0) return null;
  const nameOf = (item: EscalatedCase) => {
    const category = categories.find(({ id }) => id === item.categoryId);
    return category ? policyText(category.subcategory, language) : text.cases.untitled;
  };
  const detailsOf = (item: EscalatedCase) => {
    const department = departments.find(({ id }) => id === item.departmentId);
    const due = item.escalationDueAt ?? item.dueAt;
    return [
      item.reference,
      department && policyText(department.name, language),
      due && text.cases.dueBy.replace("{date}", formatDate(due, language, true)),
    ];
  };
  return (
    <section>
      <h2 className="text-xl font-semibold">
        {title} <span className="text-muted-foreground">{items.length}</span>
      </h2>
      <ul className="mt-2 divide-y">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              href={`/work/cases/${item.id}`}
              className="-mx-3 flex items-center gap-4 rounded-xl px-3 py-4 transition-colors duration-200 hover:bg-muted"
            >
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{nameOf(item)}</span>
                <span className="mt-0.5 block text-sm text-muted-foreground">
                  {detailsOf(item).filter(Boolean).join(" · ")}
                </span>
                {item.attentionReason && (
                  <span className="mt-1 block text-sm">{item.attentionReason}</span>
                )}
              </span>
              <ChevronRightIcon className="size-5 shrink-0" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
