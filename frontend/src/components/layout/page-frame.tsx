import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The width and side padding every page shares. */
export function PageFrame({
  children,
  narrow = false,
  className,
}: {
  children: ReactNode;
  narrow?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mx-auto w-full px-4 py-6 md:px-6 md:py-10 xl:px-8",
        narrow ? "max-w-2xl" : "max-w-7xl",
        className,
      )}
    >
      {children}
    </div>
  );
}
