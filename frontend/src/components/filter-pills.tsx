import type { Route } from "next";
import Link from "next/link";
import { cn } from "@/lib/utils";

export interface Pill {
  href: Route | { pathname: Route; query: Record<string, string> };
  label: string;
  active: boolean;
  count?: number;
}

/** A row of rounded filters. It scrolls sideways on a phone. */
export function FilterPills({ label, pills }: { label: string; pills: Pill[] }) {
  return (
    <nav
      aria-label={label}
      className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0"
    >
      {pills.map(({ href, label: name, active, count }) => (
        <Link
          key={name}
          href={href}
          scroll={false}
          aria-current={active ? "page" : undefined}
          className={cn(
            "flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-5 text-sm font-medium transition-colors duration-200",
            active
              ? "border-primary bg-primary text-primary-foreground"
              : "bg-card hover:border-primary",
          )}
        >
          {name}
          {count !== undefined && (
            <span className={active ? undefined : "text-muted-foreground"}>{count}</span>
          )}
        </Link>
      ))}
    </nav>
  );
}
