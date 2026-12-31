import type { Route } from "next";
import Link from "next/link";
import { cn } from "@/lib/utils";

export interface Pill {
  href: Route | { pathname: Route; query: Record<string, string> };
  label: string;
  active: boolean;
  count?: number;
}

/** A row of rounded filters. Wraps before labels can be clipped. */
export function FilterPills({ label, pills }: { label: string; pills: Pill[] }) {
  return (
    <nav aria-label={label} className="flex min-w-0 flex-wrap gap-1.5">
      {pills.map(({ href, label: name, active, count }) => (
        <Link
          key={name}
          href={href}
          scroll={false}
          aria-current={active ? "page" : undefined}
          className={cn(
            "flex min-h-11 max-w-full items-center gap-2 rounded-xl border px-3 text-sm font-medium transition-colors duration-200",
            active
              ? "border-primary bg-brand-tint font-semibold text-foreground"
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
