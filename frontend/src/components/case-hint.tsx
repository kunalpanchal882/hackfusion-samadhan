import type { CaseSummary } from "@hackfusion/shared";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";

/** What tells one row of a staff list from the next: the words, the place, and priority. */
export async function CaseHint({
  excerpt,
  locality,
  taluka,
  priority,
  priorityLabel,
}: Pick<CaseSummary, "excerpt" | "locality" | "taluka" | "priority"> & { priorityLabel?: string }) {
  const { text, language } = await getText();
  const { priorities } = text.staff.case;
  const place = [locality, taluka && policyText(taluka, language)].filter(Boolean).join(", ");
  const urgent = priority === "HIGH" || priority === "CRITICAL";
  return (
    <>
      {excerpt && <span className="line-clamp-1 text-sm break-words">{excerpt}</span>}
      <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-muted-foreground">
        {place && <span className="font-medium text-foreground">{place}</span>}
        {priority && (
          <span className={cn(urgent && "font-semibold text-foreground")}>
            {priorityLabel ?? text.staff.case.priority}: {priorities[priority]}
          </span>
        )}
      </span>
    </>
  );
}
