import type { ReactNode } from "react";

export function PageTitle({
  title,
  note,
  actions,
}: {
  title: ReactNode;
  note?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex shrink-0 flex-wrap items-end justify-between gap-x-6 gap-y-3 px-2 pt-2 md:px-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-medium md:text-3xl">{title}</h1>
        {note && <p className="mt-0.5 text-sm text-muted-foreground">{note}</p>}
      </div>
      {actions}
    </header>
  );
}
