import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function PageTitle({
  title,
  Icon,
  note,
  actions,
}: {
  title: ReactNode;
  Icon?: LucideIcon;
  note?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex shrink-0 flex-wrap items-end justify-between gap-x-6 gap-y-3 px-2 pt-2 md:px-3">
      <div className="flex min-w-0 flex-1 basis-64 items-center gap-3 wrap-anywhere">
        {Icon && (
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-card/80 text-primary shadow-soft md:size-11">
            <Icon aria-hidden="true" className="size-5" />
          </span>
        )}
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{title}</h1>
          {note && <p className="mt-0.5 text-sm text-muted-foreground">{note}</p>}
        </div>
      </div>
      {actions}
    </header>
  );
}
