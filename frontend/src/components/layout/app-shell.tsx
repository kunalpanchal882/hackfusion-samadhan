import type { ReactNode } from "react";
import { SkipLink } from "./skip-link";

/** Desktop pages scroll inside the shell. On phones the document scrolls. */
export function AppShell({
  header,
  side,
  bottom,
  children,
}: {
  header: ReactNode;
  side?: ReactNode;
  bottom?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-panel md:h-dvh md:p-2 xl:p-3">
      <SkipLink />
      <div className="flex min-h-dvh flex-col md:h-full md:min-h-0 md:px-3 md:pb-3">
        {header}
        <div className="flex min-h-0 flex-1 gap-3 md:p-3">
          {side}
          <main
            id="content"
            className="flex min-w-0 flex-1 flex-col pb-[calc(5rem+env(safe-area-inset-bottom))] md:min-h-0 md:pb-0"
          >
            {children}
          </main>
        </div>
      </div>
      {bottom}
    </div>
  );
}
