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
  caseId,
  list,
  children,
}: {
  caseId: string;
  list: ListPlace;
  children: ReactNode;
}) {
  const open = list.openCase === caseId;
  const look = "gap-1 px-4 py-3.5 transition-colors duration-200";
  return (
    <>
      <Link
        href={`/work/cases/${caseId}`}
        className={cn("grid hover:bg-muted lg:hidden", look)}
      >
        {children}
      </Link>
      <Link
        href={{ pathname: list.path, query: { ...list.query, case: caseId } }}
        scroll={false}
        aria-current={open ? "true" : undefined}
        className={cn(
          "hidden lg:grid",
          look,
          open ? "bg-brand-tint" : "hover:bg-muted",
        )}
      >
        {children}
      </Link>
    </>
  );
}
