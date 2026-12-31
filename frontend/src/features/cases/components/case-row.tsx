import type { CaseSummary } from "@hackfusion/shared";
import { ReviewSummary } from "./review-summary";
import { CaseHint } from "@/components/case-hint";
import { CaseRowLink, type ListPlace } from "@/components/case-row-link";
import { GroupBadge } from "@/components/group-badge";
import { StatusBadge } from "@/components/status-badge";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { DepartmentNames } from "@/components/department-names";
import { DueDate } from "./due-date";

export async function CaseRow({ item, list }: { item: CaseSummary; list: ListPlace }) {
  const { text, language } = await getText();
  return (
    <CaseRowLink caseId={item.id} list={list}>
      <span className="flex flex-wrap items-center justify-between gap-2">
        <span className="min-w-0 flex-1 basis-36 font-semibold">
          {item.category ? policyText(item.category.subcategory, language) : text.cases.untitled}
        </span>
        <StatusBadge status={item.status} forStaff />
      </span>
      <GroupBadge group={item.group} />
      <DepartmentNames item={item} className="text-sm" />
      <ReviewSummary item={item} />
      <CaseHint {...item} priorityLabel={text.staff.today.casePriority} />
      <span className="flex flex-wrap justify-between gap-x-3 text-sm">
        <DueDate item={item} />
        <span className="text-muted-foreground">{item.reference}</span>
      </span>
    </CaseRowLink>
  );
}
