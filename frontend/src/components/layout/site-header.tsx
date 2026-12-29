import type { Route } from "next";
import type { ReactNode } from "react";
import { Brand } from "./brand";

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
    <header className="sticky top-0 z-20 border-b bg-background">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 md:h-20 md:px-6 xl:px-8">
        <Brand home={home} />
        {nav}
        <div className="flex items-center gap-1">{children}</div>
      </div>
    </header>
  );
}
