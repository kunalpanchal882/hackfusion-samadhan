import type { CaseSummary } from "@hackfusion/shared";
import Link from "next/link";
import { CasePhoto } from "@/components/case-photo";
import { StatusBadge } from "@/components/status-badge";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { CaseProgress } from "./case-progress";
import { DueDate } from "./due-date";
import { NextStep } from "./next-step";

const NO_JOURNEY = new Set(["DRAFT", "CANCELLED"]);

/** Answers what a citizen comes back for: where is it, who has it, and by when. */
export async function CaseCard({ item }: { item: CaseSummary }) {
  const { text, language } = await getText();
  const details = [item.locality, item.taluka && policyText(item.taluka, language)]
    .filter(Boolean)
    .join(", ");
  return (
    <Link
      href={`/complaints/${item.id}`}
      className="flex h-full flex-col gap-5 rounded-2xl bg-card shadow-soft p-4 transition-shadow duration-200 ease-standard hover:shadow-raised md:p-5"
    >
      <div className="flex items-center gap-4">
        <div className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-tint">
          <CasePhoto item={item} />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-lg leading-snug font-semibold">
            {item.category
              ? policyText(item.category.subcategory, language)
              : text.cases.untitled}
          </h3>
          <p className="text-sm text-muted-foreground">
            {details || text.draft.stillNeeded}
            {item.reference && (
              <>
                {" · "}
                <span className="whitespace-nowrap">{item.reference}</span>
              </>
            )}
          </p>
        </div>
      </div>
      {NO_JOURNEY.has(item.status) ? (
        <StatusBadge status={item.status} />
      ) : (
        <CaseProgress status={item.status} />
      )}
      <div className="mt-auto border-t pt-4">
        <NextStep item={item} />
        <DueDate item={item} className="mt-1 text-sm font-medium" />
      </div>
    </Link>
  );
}
