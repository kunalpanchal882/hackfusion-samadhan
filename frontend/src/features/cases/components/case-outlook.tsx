import type { CaseDetail } from "@hackfusion/shared";
import { StatusBadge } from "@/components/status-badge";
import { ReviewNotice } from "@/components/review-notice";
import { getText } from "@/lib/i18n/server";
import { CaseProgress } from "./case-progress";
import { DueDate } from "./due-date";
import { NextStep } from "./next-step";
import { raisedTo } from "../raised";

/** What happens next, who does it and by when, for the citizen. */
export async function CaseOutlook({ item }: { item: CaseDetail }) {
  const { text } = await getText();
  const { cases } = text;
  const raised = raisedTo(item);
  return (
    <div className="grid gap-3 rounded-2xl bg-card p-4 shadow-soft sm:p-5">
      {item.status === "CANCELLED" ? (
        <StatusBadge status={item.status} />
      ) : (
        <CaseProgress status={item.status} />
      )}
      <div className="grid gap-2 border-t pt-3">
        {item.status === "CLOSED" && <StatusBadge status={item.status} />}
        <ReviewNotice item={item} />
        {item.status !== "CLOSED" && item.status !== "CANCELLED" && (
          <h2 className="text-sm font-semibold text-link">{cases.nextLabel}</h2>
        )}
        <NextStep
          item={item}
          departments={item.departments}
          className={raised ? undefined : "text-lg font-semibold"}
        />
        {raised && item.dueAt && <p className="mt-2 text-sm text-muted-foreground">{cases.originalDue}</p>}
        <DueDate item={item} />
      </div>
    </div>
  );
}
