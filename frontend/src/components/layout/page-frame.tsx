import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { PageTitle } from "./page-title";
import { Panel } from "./panel";

/** The title sits on the blue gradient above the content sheets. */
export function PageFrame({
  title,
  Icon,
  note,
  actions,
  aside,
  below,
  narrow = false,
  centered = false,
  detail = false,
  className,
  children,
}: {
  title?: ReactNode;
  Icon?: LucideIcon;
  note?: ReactNode;
  /** Beside the title. */
  actions?: ReactNode;
  /** A second sheet at the side, and right after the first one on small screens. */
  aside?: ReactNode;
  /** Goes on after the first sheet, and after the aside on small screens. */
  below?: ReactNode;
  /** For forms and texts, which are hard to read when wide. */
  narrow?: boolean;
  /** In the middle of the sheet, for a page with one short thing to do. */
  centered?: boolean;
  /** A bounded, content-height layout for detail pages. */
  detail?: boolean;
  /** For the content on the main sheet. */
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("flex flex-1 flex-col gap-3 px-3 pb-3 md:min-h-0 md:p-0", detail && "@container/detail mx-auto w-full", detail && (narrow ? "max-w-3xl" : "max-w-[68rem]"))}>
      {title && <PageTitle Icon={Icon} title={title} note={note} actions={actions} />}
      <div
        className={cn(
          // `relative`, so that hidden text for screen readers stays inside and adds no height.
          "relative grid flex-1 grid-cols-1 gap-3 md:min-h-0 md:overflow-y-auto",
          detail && "content-start items-start pb-2",
          aside && (detail ? "@4xl/detail:grid-cols-[minmax(0,1fr)_19rem]" : "xl:grid-cols-[minmax(0,1fr)_20rem]"),
          below && "grid-rows-[auto_auto_1fr] xl:grid-rows-[auto_1fr]",
        )}
      >
        <Panel className={cn(centered && "grid grid-cols-1 content-center", detail && "md:p-5")}>
          <div className={cn(narrow && "mx-auto max-w-2xl", className)}>{children}</div>
        </Panel>
        {aside && <Panel className={cn("md:p-5", below && "xl:row-span-2")}>{aside}</Panel>}
        {below && <Panel>{below}</Panel>}
      </div>
    </div>
  );
}
