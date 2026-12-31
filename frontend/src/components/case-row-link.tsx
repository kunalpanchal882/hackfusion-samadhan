import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface ListPlace {
  /** The page that holds the list, with its filters. */
  path: Route;
  query: Record<string, string>;
  /** The case that is open beside the list. */
  openCase?: string;
}

/** Opens a case beside the list on a wide screen, and on its own page on a narrow one. */
export function CaseRowLink({
  compact,
  caseId,
  list,
  children,
}: {
  compact?: boolean;
  caseId: string;
  list: ListPlace;
  children: ReactNode;
}) {
  const open = list.openCase === caseId;
  const look = cn("min-w-0 grid-cols-1 gap-1.5 wrap-anywhere transition-colors duration-200", compact ? "rounded-lg p-2 max-md:px-0" : "px-4 py-3");
  return (
    <>
      <Link href={`/work/cases/${caseId}`} className={cn("grid hover:bg-muted @4xl/desk:hidden", look)}>
        {children}
      </Link>
      <Link
        href={{ pathname: list.path, query: { ...list.query, case: caseId } }}
        scroll={false}
        aria-current={open ? "true" : undefined}
        className={cn(
          "hidden @4xl/desk:grid",
          look,
          open ? cn("border-s-4 border-primary bg-brand-tint font-medium", !compact && "ps-3") : "hover:bg-muted",
        )}
      >
        {children}
      </Link>
    </>
  );
}
