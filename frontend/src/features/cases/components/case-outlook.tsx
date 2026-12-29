import type { CaseDetail } from "@hackfusion/shared";
import { StatusBadge } from "@/components/status-badge";
import { getText } from "@/lib/i18n/server";
import { CaseProgress } from "./case-progress";
import { DueDate } from "./due-date";
import { NextStep } from "./next-step";

/** What happens next, who does it and by when, for the citizen. */
export async function CaseOutlook({ item }: { item: CaseDetail }) {
  const { text } = await getText();
  const late = item.overdue && item.escalationLevel !== "OFFICER";
  return (
    <div className="grid gap-5 rounded-2xl bg-card shadow-soft p-5 md:p-6">
      {item.status === "CANCELLED" ? (
        <StatusBadge status={item.status} />
      ) : (
        <CaseProgress status={item.status} />
      )}
      <div className="border-t pt-5">
        <NextStep item={item} className="text-lg font-semibold" />
        <DueDate item={item} className="mt-1" />
        {late && <p className="mt-1 text-muted-foreground">{text.cases.late}</p>}
      </div>
    </div>
  );
}
