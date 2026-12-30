import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

/** A link on its own line, tall enough for a finger. */
export function TextLink({ href, children }: { href: Route; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="flex min-h-11 w-fit shrink-0 items-center text-sm font-medium text-primary underline underline-offset-4"
    >
      {children}
    </Link>
  );
}
