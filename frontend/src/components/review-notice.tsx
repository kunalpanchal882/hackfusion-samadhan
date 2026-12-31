import type { CaseDetail } from "@hackfusion/shared";
import { Clock3Icon, ShieldCheckIcon } from "lucide-react";
import { fill, formatDate } from "@/lib/i18n/language";
import { getText } from "@/lib/i18n/server";

/** The review deadline is separate from the department's original promise. */
export async function ReviewNotice({ item, forStaff = false }: { item: CaseDetail; forStaff?: boolean }) {
  const { text, language } = await getText();
  const { escalationLevel: level, escalationCause: cause, escalationDueAt: due } = item;
  if (level === "OFFICER" || ["CLOSED", "CANCELLED", "RESOLVED"].includes(item.status)) return null;
  const owner = forStaff && item.staff?.escalationOwner?.name;
  return (
    <div className="grid gap-1 rounded-xl bg-info-tint p-4 text-sm">
      <p className="flex items-center gap-2 font-semibold">
        <ShieldCheckIcon className="size-5 shrink-0 text-primary" aria-hidden="true" />
        {forStaff ? [text.staff.today.handoff, owner || text.staff.roles[level]].join(" · ") : text.cases.raised[level]}
      </p>
      {cause && <p>{forStaff && cause === "NOT_FIXED" ? text.staff.today.disputed : text.cases.raisedWhy[cause]}</p>}
      {due && (
        <p className="flex items-center gap-2 font-medium">
          <Clock3Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
          {fill(forStaff ? text.staff.today.reviewBy : text.cases.raisedUntil, {
            date: formatDate(due, language, true).replace(/ (am|pm)$/i, "\u00a0$1"),
          })}
        </p>
      )}
    </div>
  );
}
