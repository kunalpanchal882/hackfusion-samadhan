import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** A pale sheet on the blue panel. It scrolls by itself on wide screens. */
export function Panel({ className, ...props }: ComponentProps<"section">) {
  return (
    <section
      className={cn(
        "min-w-0 rounded-2xl bg-sheet p-4 md:min-h-0 md:overflow-y-auto md:p-6",
        className,
      )}
      {...props}
    />
  );
}
