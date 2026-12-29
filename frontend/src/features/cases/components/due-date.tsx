import type { CaseSummary } from "@hackfusion/shared";
import { fill, formatDate } from "@/lib/i18n/language";
import { getText } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";

const NOT_RUNNING = new Set(["DRAFT", "RESOLVED", "CLOSED", "CANCELLED"]);

/** The deadline, while one is running. */
export async function DueDate({
  item,
  className,
}: {
  item: CaseSummary;
  className?: string;
}) {
  const { text, language } = await getText();
  if (!item.dueAt || NOT_RUNNING.has(item.status)) return null;
  const template = item.overdue ? text.cases.overdue : text.cases.dueBy;
  return (
    <p className={cn(item.overdue && "font-medium text-destructive", className)}>
      {fill(template, { date: formatDate(item.dueAt, language) })}
    </p>
  );
}
