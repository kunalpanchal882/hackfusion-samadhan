import type { CaseSummary } from "@hackfusion/shared";
import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { CitizenCaseStatus } from "./citizen-case-status";
import { CitizenCaseSummary } from "./citizen-case-summary";

export function CaseCard({ item }: { item: CaseSummary }) {
  return (
    <Link
      href={`/complaints/${item.id}`}
      className="group grid min-w-0 gap-3 rounded-2xl bg-card p-4 shadow-soft transition-shadow hover:shadow-raised"
    >
      <div className="flex min-w-0 items-start justify-between gap-2 group-hover:underline">
        <CitizenCaseSummary item={item} showPhoto />
        <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </div>
      <div className="border-t pt-3"><CitizenCaseStatus item={item} /></div>
    </Link>
  );
}
