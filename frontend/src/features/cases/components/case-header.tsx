import type { CaseDetail } from "@hackfusion/shared";
import { CircleCheckIcon, ShieldCheckIcon } from "lucide-react";
import { StatusBadge } from "@/components/status-badge";
import { fill } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { CaseOutlook } from "./case-outlook";

export async function CaseHeader({
  item,
  justSent = false,
  forStaff = false,
  beside = false,
}: {
  item: CaseDetail;
  justSent?: boolean;
  forStaff?: boolean;
  /** Shown beside a list, on a page that has its own title. */
  beside?: boolean;
}) {
  const Title = beside ? "h2" : "h1";
  const { text, language } = await getText();
  return (
    <header className="grid gap-4">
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
      <div>
        <Title className="text-2xl font-bold md:text-3xl">
          {item.category
            ? policyText(item.category.subcategory, language)
            : text.cases.untitled}
        </Title>
        {item.reference && (
          <p className="mt-1 text-muted-foreground">
            {text.cases.reference} {item.reference}
          </p>
        )}
      </div>
      {forStaff ? (
        <StatusBadge status={item.status} forStaff />
      ) : (
        <CaseOutlook item={item} />
      )}
      {item.identityProtected && (
        <p className="flex gap-3 rounded-xl bg-info-tint p-4 text-sm">
          <ShieldCheckIcon className="size-5 shrink-0" aria-hidden="true" />
          {forStaff ? text.staff.case.hidden : text.draft.protected}
        </p>
      )}
    </header>
  );
}
