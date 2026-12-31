import type { Route } from "next";
import type { ReactNode } from "react";
import { Brand } from "./brand";

/** The name on the left, and one white pill with the menu and tools on the right. */
export function SiteHeader({
  home = "/",
  nav,
  children,
}: {
  home?: Route;
  nav?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="flex min-h-16 shrink-0 flex-wrap items-center justify-between gap-1 px-3 md:min-h-18 md:px-1">
      <Brand home={home} />
      <div className="flex min-h-12 max-w-full flex-wrap items-center justify-center gap-1 rounded-full bg-card p-1 shadow-soft">
        {nav}
        {children}
      </div>
    </header>
  );
}
