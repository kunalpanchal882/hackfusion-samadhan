import type { CaseSummary } from "@hackfusion/shared";
import Link from "next/link";
import { CasePhoto } from "@/components/case-photo";
import { StatusBadge } from "@/components/status-badge";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { DueDate } from "./due-date";

/** Picture first, then a few quiet lines. */
export async function CaseCard({ 
  item,
  base = "/complaints",
}: {
  item: CaseSummary;
  base?: "/complaints" | "/work/cases";
}) {
  const { text, language } = await getText();
  const place = [item.locality, item.taluka && policyText(item.taluka, language)]
    .filter(Boolean)
    .join(", ");
  return (
    <Link href={`${base}/${item.id}`} className="group block rounded-xl outline-offset-4">
      <div className="relative flex aspect-4/3 items-center justify-center overflow-hidden rounded-xl bg-muted">
        <CasePhoto item={item} />
        <div className="absolute top-3 left-3">
          <StatusBadge status={item.status} floating forStaff={base !== "/complaints"} />
        </div>
      </div>
      <h3 className="mt-3 truncate font-semibold">
        {item.category
          ? policyText(item.category.subcategory, language)
          : text.cases.untitled}
      </h3>
      <p className="mt-0.5 truncate text-sm text-muted-foreground">
        {place || text.draft.stillNeeded}
      </p>
      {item.reference && (
        <p className="mt-0.5 text-sm text-muted-foreground">{item.reference}</p>
      )}
      <DueDate item={item} className="mt-1 text-sm" />
    </Link>
  );
}
