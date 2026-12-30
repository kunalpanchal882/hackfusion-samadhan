import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { PageTitle } from "./page-title";
import { Panel } from "./panel";

/** A title on the blue panel, and the page on sheets below it. They scroll together. */
export function PageFrame({
  title,
  note,
  actions,
  aside,
  below,
  glow = false,
  narrow = false,
  className,
  children,
}: {
  title?: ReactNode;
  note?: ReactNode;
  /** Beside the title. */
  actions?: ReactNode;
  /** A second sheet at the side, and right after the first one on small screens. */
  aside?: ReactNode;
  /** Goes on after the first sheet, and after the aside on small screens. */
  below?: ReactNode;
  /** Light at the bottom of the sheet, where someone writes. */
  glow?: boolean;
  /** For forms and texts, which are hard to read when wide. */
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
          // `relative`, so that hidden text for screen readers stays inside and adds no height.
          "relative grid flex-1 grid-cols-1 gap-3 md:min-h-0 md:overflow-y-auto md:rounded-2xl",
          aside && "lg:grid-cols-[minmax(0,1fr)_20rem]",
          below && "grid-rows-[auto_auto_1fr] lg:grid-rows-[auto_1fr]",
        )}
      >
        <Panel className={cn(glow && "bg-glow")}>
          <div className={cn(narrow && "mx-auto max-w-2xl", className)}>{children}</div>
        </Panel>
        {aside && <Panel className={cn("md:p-5", below && "lg:row-span-2")}>{aside}</Panel>}
        {below && <Panel>{below}</Panel>}
      </div>
    </div>
  );
}
