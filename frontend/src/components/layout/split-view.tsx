import type { ReactNode } from "react";
import { Panel } from "./panel";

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
    <div className="grid flex-1 grid-cols-1 gap-3 md:min-h-0 lg:grid-cols-[2fr_3fr]">
      <Panel className="@container md:p-5">{list}</Panel>
      <Panel aria-label={label} className="hidden lg:block">
        {children}
      </Panel>
    </div>
  );
}
