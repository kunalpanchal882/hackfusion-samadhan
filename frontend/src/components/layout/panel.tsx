import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** The page or `SplitView` handles scrolling for this section. */
export function Panel({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("relative min-w-0 rounded-2xl bg-sheet p-4 md:p-6", className)} {...props} />;
}
