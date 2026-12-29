import type { ReactNode } from "react";
import { PageTitle } from "./page-title";

/** Like `PageFrame`, for a page that brings its own sheets. */
export function PlainFrame({
  title,
  note,
  actions,
  children,
}: {
  title: ReactNode;
  note?: ReactNode;
  /** Beside the title. */
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col gap-3 px-3 pb-3 md:min-h-0 md:p-0">
      <PageTitle title={title} note={note} actions={actions} />
      {children}
    </div>
  );
}
