import type { CaseSummary } from "@hackfusion/shared";
import Link from "next/link";
import { CasePhoto } from "@/components/case-photo";
import { StatusBadge } from "@/components/status-badge";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { raisedTo } from "../raised";
import { DueDate } from "./due-date";
import { NextStep } from "./next-step";

/** Tells complaints apart, and answers where each one is, who has it and by when. */
export async function CaseCard({ item }: { item: CaseSummary }) {
  const { text, language } = await getText();
  const place = [item.locality, item.taluka && policyText(item.taluka, language)]
    .filter(Boolean)
    .join(", ");
  const raised = raisedTo(item);
  return (
    <Link
      href={`/complaints/${item.id}`}
      className="group flex h-full flex-col gap-4 rounded-2xl bg-card shadow-soft p-4 transition-shadow duration-200 ease-standard hover:shadow-raised md:p-5"
    >
      <div className="flex items-start gap-4">
        <div className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-tint">
          <CasePhoto item={item} />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-lg leading-snug font-semibold">
            {item.category
              ? policyText(item.category.subcategory, language)
              : text.cases.untitled}
          </h3>
          <p className="text-sm">{place || text.draft.stillNeeded}</p>
          {item.reference && (
            <p className="text-sm text-muted-foreground">{item.reference}</p>
          )}
        </div>
      </div>
      {item.excerpt && <p className="line-clamp-2 text-sm break-words">{item.excerpt}</p>}
      <div className="mt-auto grid gap-2 border-t pt-4">
        <StatusBadge status={item.status} />
        {raised ? (
          <p className="font-medium">{text.cases.raised[raised]}</p>
        ) : (
          <NextStep item={item} />
        )}
        <DueDate item={item} className="text-sm font-medium" />
      </div>
    </Link>
  );
}
