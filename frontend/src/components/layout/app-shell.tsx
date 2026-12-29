import type { ReactNode } from "react";
import { SkipLink } from "./skip-link";

/**
 * A rounded frame that fills the screen: the menu on top, and a blue panel with an optional side
 * menu. Inside it, every page scrolls its own sheets. A phone has no frame and scrolls normally.
 */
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
    <div className="min-h-dvh bg-background md:h-dvh md:p-3 xl:p-5">
      <SkipLink />
      <div className="flex min-h-dvh flex-col bg-panel md:h-full md:min-h-0 md:rounded-3xl md:bg-frame md:px-4 md:pb-4 md:shadow-frame">
        {header}
        <div className="flex min-h-0 flex-1 gap-3 md:rounded-2xl md:bg-panel md:p-3">
          {side}
          <main id="content" className="flex min-w-0 flex-1 flex-col pb-20 md:min-h-0 md:pb-0">
            {children}
          </main>
        </div>
      </div>
      {bottom}
    </div>
  );
}
