import type { CaseDetail } from "@hackfusion/shared";
import { StatusBadge } from "@/components/status-badge";
import { fill, formatDate } from "@/lib/i18n/language";
import { getText } from "@/lib/i18n/server";
import { CaseProgress } from "./case-progress";
import { DueDate } from "./due-date";
import { NextStep } from "./next-step";
import { raisedTo } from "../raised";

/** What happens next, who does it and by when, for the citizen. */
export async function CaseOutlook({ item }: { item: CaseDetail }) {
  const { text, language } = await getText();
  const { cases } = text;
  const raised = raisedTo(item);
  return (
    <div className="grid gap-5 rounded-2xl bg-card shadow-soft p-5 md:p-6">
      {item.status === "CANCELLED" ? (
        <StatusBadge status={item.status} />
      ) : (
        <CaseProgress status={item.status} />
      )}
      <div className="border-t pt-5">
        {raised && (
          <div className="mb-4 rounded-xl bg-info-tint p-4">
            <p className="text-lg font-semibold">{cases.raised[raised]}</p>
            <p className="mt-1">
              {item.escalationCause && cases.raisedWhy[item.escalationCause]}{" "}
              {item.escalationDueAt &&
                fill(cases.raisedUntil, { date: formatDate(item.escalationDueAt, language) })}
            </p>
          </div>
        )}
        <NextStep
          item={item}
          departments={item.departments}
          className={raised ? undefined : "text-lg font-semibold"}
        />
        <DueDate item={item} className="mt-1" />
      </div>
    </div>
  );
}
