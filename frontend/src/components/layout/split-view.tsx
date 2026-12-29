import type { ReactNode } from "react";

/** A list with the open item beside it. A narrow screen only has the list. */
export function SplitView({
  list,
  label,
  children,
}: {
  list: ReactNode;
  /** Names the side with the open item. */
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[2fr_3fr]">
      <div className="min-w-0">{list}</div>
      <section
        aria-label={label}
        className="sticky top-26 hidden max-h-[calc(100dvh-8rem)] min-w-0 overflow-y-auto rounded-2xl border bg-card p-6 lg:block"
      >
        {children}
      </section>
    </div>
  );
}
