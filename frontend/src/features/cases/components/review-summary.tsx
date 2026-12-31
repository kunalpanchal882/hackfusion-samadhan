import type { CaseSummary } from "@hackfusion/shared";
import { ShieldCheckIcon } from "lucide-react";
import { fill, formatDate } from "@/lib/i18n/language";
import { getText } from "@/lib/i18n/server";
import { raisedTo } from "../raised";

export async function ReviewSummary({ item }: { item: CaseSummary }) {
  const raised = raisedTo(item);
  if (!raised) return null;
  const { text, language } = await getText();
  return (
    <span className="flex items-center gap-2 text-sm font-medium text-link">
      <ShieldCheckIcon className="size-4 shrink-0" aria-hidden="true" />
      {text.staff.roles[raised]}
      {item.escalationDueAt && " · " + fill(text.staff.today.reviewBy, {
        date: formatDate(item.escalationDueAt, language, true),
      })}
    </span>
  );
}
