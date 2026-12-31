import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Panel } from "./panel";

const SCROLLS = "md:min-h-0 md:overflow-y-auto md:overscroll-contain";

/** A list on one sheet with the open item on another. A narrow screen only has the list. */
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
    <div className="@container/desk flex min-h-0 flex-1 gap-3">
      <Panel className={cn("@container min-w-0 flex-1 md:p-4 @4xl/desk:flex-[2]", SCROLLS)}>{list}</Panel>
      {children && (
        <Panel
          aria-label={label}
          className={cn("hidden min-w-0 md:p-4 @4xl/desk:block @4xl/desk:flex-[3]", SCROLLS)}
        >
          {children}
        </Panel>
      )}
    </div>
  );
}
