import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { PageTitle } from "./page-title";
import { Panel } from "./panel";

/** A title on the blue panel, and the page on a sheet below it. */
export function PageFrame({
  title,
  note,
  actions,
  aside,
  glow = false,
  narrow = false,
  className,
  children,
}: {
  title?: ReactNode;
  note?: ReactNode;
  /** Beside the title. */
  actions?: ReactNode;
  /** A second sheet, below the first on small screens. */
  aside?: ReactNode;
  /** Light at the bottom of the sheet, where someone writes. */
  glow?: boolean;
  narrow?: boolean;
  /** For the content on the main sheet. */
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col gap-3 px-3 pb-3 md:min-h-0 md:p-0">
      {title && <PageTitle title={title} note={note} actions={actions} />}
      <div
        className={cn(
          "grid flex-1 grid-cols-1 gap-3 md:min-h-0",
          aside && "lg:grid-cols-[minmax(0,1fr)_20rem]",
        )}
      >
        <Panel className={cn(glow && "bg-glow")}>
          <div className={cn(narrow && "mx-auto max-w-2xl", className)}>{children}</div>
        </Panel>
        {aside && <Panel className="md:p-5">{aside}</Panel>}
      </div>
    </div>
  );
}
