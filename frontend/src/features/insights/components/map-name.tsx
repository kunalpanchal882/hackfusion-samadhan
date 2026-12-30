import type { ReactNode } from "react";

/** A place name that stays readable on roads and shading. */
export function MapName({ children }: { children: ReactNode }) {
  return (
    <span className="max-w-36 truncate rounded-md bg-card/85 px-1.5 text-xs font-semibold text-foreground">
      {children}
    </span>
  );
}
