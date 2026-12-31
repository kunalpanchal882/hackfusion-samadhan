import type { CaseStatus } from "@hackfusion/shared";
import { CheckIcon } from "lucide-react";
import { getText } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";

const STEPS = ["sent", "department", "work", "confirm"] as const;

/** The step that is happening now. Past the end means finished, absent means no journey. */
const CURRENT: Partial<Record<CaseStatus, number>> = {
  SUBMITTED: 1,
  HUMAN_REVIEW: 1,
  ASSIGNED: 1,
  REOPENED: 1,
  IN_PROGRESS: 2,
  RESOLVED: 3,
  CLOSED: 4,
};

/** Where a complaint is, from sent to confirmed. */
export async function CaseProgress({ status }: { status: CaseStatus }) {
  const { text } = await getText();
  const current = CURRENT[status];
  if (current === undefined) return null;
  return (
    <ol className="grid grid-cols-4" aria-label={text.cases.progress}>
      {STEPS.map((step, index) => {
        const done = index < current;
        const now = index === current;
        const label = step === "department" && (status === "HUMAN_REVIEW" || status === "SUBMITTED")
          ? text.status[status]
          : step === "work" && done ? text.cases.responseStep : text.cases.steps[step];
        return (
          <li
            key={step}
            aria-current={now ? "step" : undefined}
            className="relative flex flex-col items-center gap-1.5 text-center"
          >
            {index > 0 && (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-3 right-1/2 h-0.5 w-full -translate-y-1/2",
                  done || now ? "bg-brand" : "bg-border",
                )}
              />
            )}
            <span
              aria-hidden="true"
              className={cn(
                "relative z-10 flex size-6 items-center justify-center rounded-full border-2",
                done && "border-primary bg-primary text-primary-foreground",
                now && "border-primary bg-card ring-4 ring-brand-tint",
                !done && !now && "border-border bg-card",
              )}
            >
              {done && <CheckIcon className="size-3.5" strokeWidth={3} />}
              {now && <span className="size-2.5 rounded-full bg-primary" />}
            </span>
            <span
              className={cn(
                "max-w-full px-0.5 text-xs leading-tight wrap-anywhere",
                now ? "font-semibold text-link" : "text-muted-foreground",
              )}
            >
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
