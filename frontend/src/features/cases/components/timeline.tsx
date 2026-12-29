import type { TimelineEntry } from "@hackfusion/shared";
import { formatDate } from "@/lib/i18n/language";
import type { Text } from "@/lib/i18n/messages/en";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";
import { getTimeline } from "../queries";

/** The new status. A note that changed nothing else is just an update. */
function titleOf(entry: TimelineEntry, before: TimelineEntry | undefined, text: Text) {
  const raised = entry.escalationLevel && entry.escalationLevel !== "OFFICER";
  if (raised && entry.escalationLevel !== before?.escalationLevel) return text.cases.escalated;
  return entry.status === before?.status ? text.cases.update : text.status[entry.status];
}

/** Newest first, so the current state is on top. */
export async function Timeline({ id }: { id: string }) {
  const [{ text, language }, entries] = await Promise.all([getText(), getTimeline(id)]);
  const newestFirst = entries.toSorted((a, b) => b.at.localeCompare(a.at));
  return (
    <section>
      <h2 className="text-xl font-semibold">{text.cases.progress}</h2>
      <ol className="mt-5">
        {newestFirst.map((entry, index) => {
          const before = newestFirst.at(index + 1);
          return (
          <li key={`${entry.at}-${index}`} className="relative flex gap-4 pb-6 last:pb-0">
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
              <p className="font-medium">
                {titleOf(entry, before, text)}
              </p>
              {entry.publicUpdate && (
                <p className="mt-1 text-sm break-words">{entry.publicUpdate}</p>
              )}
              {entry.reason && (
                <p className="mt-1 text-sm break-words">
                  <span className="text-muted-foreground">{text.staff.case.internal}: </span>
                  {entry.reason}
                </p>
              )}
              <p className="mt-1 text-sm text-muted-foreground">
                {[
                  entry.department && policyText(entry.department.name, language),
                   formatDate(entry.at, language, true),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
          </li>
          );
        })}
      </ol>
    </section>
  );
}
