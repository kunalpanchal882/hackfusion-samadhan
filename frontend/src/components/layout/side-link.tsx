import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function SideLink({
  href,
  Icon,
  active = false,
  end,
  note,
  children,
}: {
  href: ComponentProps<typeof Link>["href"];
  Icon: LucideIcon;
  active?: boolean;
  /** A count or a mark at the end of the row. */
  end?: ReactNode;
  /** A second, quieter line. */
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm transition-colors duration-200",
        active ? "bg-card font-medium shadow-soft" : "hover:bg-card/50",
      )}
    >
      <Icon className="size-4.5 shrink-0" aria-hidden="true" />
      <span className={cn("min-w-0 flex-1", note && "py-2")}>
        <span className="block truncate">{children}</span>
        {note && <span className="block truncate text-muted-foreground">{note}</span>}
      </span>
      {end}
    </Link>
  );
}

export function SideHeading({ children }: { children: ReactNode }) {
  return (
    <h2 className="mt-3 mb-1 border-t border-panel-line px-3 pt-4 text-sm font-medium text-muted-foreground">
      {children}
    </h2>
  );
}
