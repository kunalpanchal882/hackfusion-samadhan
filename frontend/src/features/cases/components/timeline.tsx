import { HistoryIcon } from "lucide-react";
import type { TimelineEntry } from "@hackfusion/shared";
import { fill, formatDate } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";
import { getTimeline } from "../queries";

/** What happened, by whom and why. Newest first, so the current state is on top. */
export async function Timeline({ id }: { id: string }) {
  const [{ text, language }, entries] = await Promise.all([getText(), getTimeline(id)]);
  const { cases, staff } = text;
  const notes: Partial<Record<TimelineEntry["event"], string>> = cases.eventNotes;
  // The API lists them in order. Two steps of one change can carry the same time.
  const newestFirst = entries.toReversed();

  const titleOf = ({ event, escalationLevel, department, dueAt }: TimelineEntry) => {
    if (event === "ESCALATED" && escalationLevel === "SENIOR_OFFICER") {
      return cases.raisedToSenior;
    }
    return fill(cases.events[event], {
      department: department ? policyText(department.name, language) : cases.theDepartment,
      date: dueAt ? formatDate(dueAt, language) : "",
    });
  };

  return (
    <section className="min-w-0 max-w-[65ch]">
      <h2 className="flex items-center gap-2 text-lg font-semibold"><HistoryIcon className="size-5 shrink-0 text-primary" aria-hidden="true" />{cases.progress}</h2>
      <ol className="mt-3">
        {newestFirst.map((entry, index) => {
          // Staff read the reason that was recorded. Citizens get it in plain words.
          const why = entry.reason
            ? null
            : entry.cause
              ? cases.raisedWhy[entry.cause]
              : notes[entry.event];
          return (
            <li key={`${entry.at}-${index}`} className="relative flex gap-3 pb-4 last:pb-0">
              {index < newestFirst.length - 1 && (
                <span
                  className="absolute top-4 bottom-0 left-1.5 -ml-px w-0.5 bg-border"
                  aria-hidden="true"
                />
              )}
              <span
                className={cn(
                  "relative mt-1.5 size-3 shrink-0 rounded-full",
                  index === 0 ? "bg-brand" : "bg-input",
                )}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="font-medium">{titleOf(entry)}</p>
                {entry.publicUpdate && (
                  <p className="mt-1.5 rounded-lg bg-card px-3 py-2 text-sm break-words wrap-anywhere shadow-soft">
                    {entry.publicUpdate}
                  </p>
                )}
                {!entry.publicUpdate && why && <p className="mt-0.5 text-sm">{why}</p>}
                {entry.reason && (
                  <p className="mt-1 text-sm break-words">
                    <span className="text-muted-foreground">{staff.case.internal}: </span>
                    {entry.reason}
                  </p>
                )}
                <p className="mt-1 text-sm text-muted-foreground">
                  {formatDate(entry.at, language, true)}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
