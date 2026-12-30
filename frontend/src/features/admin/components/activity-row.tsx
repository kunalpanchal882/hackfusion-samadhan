import type { ReactNode } from "react";

/** One line of a log: what happened, who did it and when. */
export function ActivityRow({
  title,
  details,
  children,
}: {
  title: ReactNode;
  details: (string | null | undefined | false)[];
  children?: ReactNode;
}) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-4">
      <div className="min-w-0">
        <p className="font-medium break-words">{title}</p>
        <p className="mt-0.5 text-sm break-words text-muted-foreground">
          {details.filter(Boolean).join(" · ")}
        </p>
      </div>
      {children}
    </li>
  );
}
