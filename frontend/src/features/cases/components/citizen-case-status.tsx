import type { CaseSummary } from "@hackfusion/shared";
import Link from "next/link";
import { StatusBadge } from "@/components/status-badge";
import { getText } from "@/lib/i18n/server";
import { raisedTo } from "../raised";
import { DueDate } from "./due-date";

export async function CitizenCaseStatus({ item, linkAction = false }: { item: CaseSummary; linkAction?: boolean }) {
  const { text } = await getText();
  const raised = raisedTo(item);
  const action = item.status === "RESOLVED" ? text.cases.reviewFix
    : item.status === "DRAFT" ? text.cases.continueDraft
    : null;
  return (
    <div className="grid justify-items-start gap-1.5 wrap-anywhere">
      <StatusBadge status={item.status} />
      {action && (linkAction ? (
        <Link href={`/complaints/${item.id}`} className="inline-flex min-h-11 items-center text-xs font-semibold text-link underline underline-offset-4">
          {action}
        </Link>
      ) : (
        <span className="text-xs font-semibold text-link">{action}</span>
      ))}
      {raised && <span className="text-xs text-muted-foreground">{text.cases.raised[raised]}</span>}
      <DueDate item={item} className="text-xs font-medium" />
    </div>
  );
}
