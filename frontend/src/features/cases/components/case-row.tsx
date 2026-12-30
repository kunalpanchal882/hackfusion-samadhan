import type { CaseSummary } from "@hackfusion/shared";
import { CaseHint } from "@/components/case-hint";
import { CaseRowLink, type ListPlace } from "@/components/case-row-link";
import { StatusBadge } from "@/components/status-badge";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { DueDate } from "./due-date";

export async function CaseRow({ item, list }: { item: CaseSummary; list: ListPlace }) {
  const { text, language } = await getText();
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
      <CaseHint {...item} />
      <span className="flex flex-wrap justify-between gap-x-3 text-sm">
        <DueDate item={item} />
        <span className="text-muted-foreground">{item.reference}</span>
      </span>
    </CaseRowLink>
  );
}
