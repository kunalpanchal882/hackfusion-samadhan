import { fill, formatDate } from "@/lib/i18n/language";
import { getText } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";

/** "Due by" or "Overdue since", with the date. */
export async function Deadline({
  dueAt,
  overdue,
  className,
}: {
  dueAt: string;
  overdue: boolean;
  className?: string;
}) {
  const { text, language } = await getText();
  return (
    <p className={cn(overdue && "font-medium text-destructive", className)}>
      {fill(overdue ? text.cases.overdue : text.cases.dueBy, {
        date: formatDate(dueAt, language),
      })}
    </p>
  );
}
