import { CircleAlertIcon } from "lucide-react";
import type { ReactNode } from "react";
import { getText } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";

interface Timed {
  id: string;
  overdue: boolean;
  dueToday: boolean;
  /** Danger to people comes before any date. */
  veryUrgent?: boolean;
}

/** Work sorted into very urgent, late, due today and later, so the first row is the one to open. */
export async function DueGroups<Item extends Timed>({
  items,
  row,
}: {
  items: Item[];
  row: (item: Item) => ReactNode;
}) {
  const { text } = await getText();
  const { today, case: words } = text.staff;
  const dated = items.filter(({ veryUrgent }) => !veryUrgent);
  const groups = [
    {
      title: words.priorities.CRITICAL,
      late: false,
      items: items.filter(({ veryUrgent }) => veryUrgent),
    },
    { title: today.overdue, late: true, items: dated.filter(({ overdue }) => overdue) },
    { title: today.dueToday, late: false, items: dated.filter(({ dueToday }) => dueToday) },
    {
      title: today.later,
      late: false,
      items: dated.filter(({ overdue, dueToday }) => !overdue && !dueToday),
    },
  ].filter((group) => group.items.length > 0);
  return (
    <div className="grid grid-cols-1 gap-6">
      {groups.map((group) => (
        <section key={group.title}>
          <h3
            className={cn(
              "flex items-center gap-1.5 font-semibold",
              group.late && "text-destructive",
            )}
          >
            {group.late && <CircleAlertIcon className="size-4" aria-hidden="true" />}
            {group.title}
            <span className="font-normal text-muted-foreground">{group.items.length}</span>
          </h3>
          <RowList items={group.items} row={row} />
        </section>
      ))}
    </div>
  );
}

export function RowList<Item extends { id: string }>({
  items,
  row,
}: {
  items: Item[];
  row: (item: Item) => ReactNode;
}) {
  return (
    <ul className="mt-2 divide-y overflow-hidden rounded-2xl bg-card shadow-soft">
      {items.map((item) => (
        <li key={item.id}>{row(item)}</li>
      ))}
    </ul>
  );
}
