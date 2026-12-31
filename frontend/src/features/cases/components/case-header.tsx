import type { CaseDetail } from "@hackfusion/shared";
import { CircleCheckIcon, ShieldCheckIcon } from "lucide-react";
import { PriorityLabel } from "@/components/priority-label";
import { GroupBadge } from "@/components/group-badge";
import { StatusBadge } from "@/components/status-badge";
import { fill } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { CaseLocation } from "./case-location";
import { CaseOutlook } from "./case-outlook";

export async function CaseHeader({
  item,
  justSent = false,
  forStaff = false,
  titled = forStaff,
}: {
  item: CaseDetail;
  justSent?: boolean;
  forStaff?: boolean;
  /** False on a page that already names the case. */
  titled?: boolean;
}) {
  const { text, language } = await getText();
  return (
    <header className="grid min-w-0 gap-3">
      {justSent && item.reference && (
        <div role="status" className="flex gap-3 rounded-xl bg-success-tint p-5">
          <CircleCheckIcon className="size-6 shrink-0 text-success" aria-hidden="true" />
          <div>
            <p className="font-semibold">{text.cases.sentTitle}</p>
            <p className="mt-1 text-sm">
              {fill(text.cases.sentText, { reference: item.reference })}
            </p>
          </div>
        </div>
      )}
      {titled && (
        <div>
          <h2 className="text-2xl font-medium">
            {item.category
              ? policyText(item.category.subcategory, language)
              : text.cases.untitled}
          </h2>
          {item.reference && (
            <p className="mt-1 text-muted-foreground">
              {text.cases.reference} {item.reference}
            </p>
          )}
        </div>
      )}
      {forStaff ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <StatusBadge status={item.status} forStaff />
          <GroupBadge group={item.group} />
          {item.priority && (
            <span className="flex flex-wrap items-center gap-1.5 text-sm">
              <span className="text-muted-foreground">{text.staff.today.casePriority}</span>
              <PriorityLabel priority={item.priority} />
            </span>
          )}
        </div>
      ) : (
        <CaseOutlook item={item} />
      )}
      <CaseLocation item={item} />
      {item.identityProtected && (
        <p className="flex w-fit max-w-full items-start gap-2 rounded-xl bg-info-tint px-3 py-2 text-sm">
          <ShieldCheckIcon className="size-5 shrink-0" aria-hidden="true" />
          {forStaff ? text.staff.case.hidden : text.draft.protected}
        </p>
      )}
    </header>
  );
}
