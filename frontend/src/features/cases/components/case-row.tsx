import type { CaseSummary } from "@hackfusion/shared";
import { CaseRowLink, type ListPlace } from "@/components/case-row-link";
import { StatusBadge } from "@/components/status-badge";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { DueDate } from "./due-date";

export async function CaseRow({ item, list }: { item: CaseSummary; list: ListPlace }) {
  const { text, language } = await getText();
  const place = [item.locality, item.taluka && policyText(item.taluka, language)];
  return (
    <CaseRowLink caseId={item.id} list={list}>
      <span className="flex items-start justify-between gap-3">
        <span className="font-semibold">
          {item.category
            ? policyText(item.category.subcategory, language)
            : text.cases.untitled}
        </span>
        <StatusBadge status={item.status} forStaff />
      </span>
      <span className="text-sm text-muted-foreground">
        {[item.reference, place.filter(Boolean).join(", ")].filter(Boolean).join(" · ")}
      </span>
      <DueDate item={item} className="text-sm" />
    </CaseRowLink>
  );
}
