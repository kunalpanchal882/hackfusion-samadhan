"use client";

import type { LucideIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface NavLink {
  href: Route;
  label: string;
  Icon: LucideIcon;
  badge?: ReactNode;
  /** A second screen that belongs to this place. */
  also?: Route;
}

/** The first screen of a section is not active on the screens below it. */
function useIsActive(links: NavLink[]) {
  const pathname = usePathname();
  const longest = links
    .filter(({ href }) => pathname === href || pathname.startsWith(`${href}/`))
    .toSorted((a, b) => b.href.length - a.href.length)[0];
  return ({ href, also }: NavLink) =>
    (href === "/admin" ? pathname === href : longest?.href === href) || also === pathname;
}

/** The places of the app in the header pill. */
export function TopTabs({ links, label }: { links: NavLink[]; label: string }) {
  const isActive = useIsActive(links);
  return (
    <nav aria-label={label} className="hidden flex-wrap items-center gap-1 md:flex">
      {links.map((link) => {
        const { href, label: name, badge } = link;
        const active = isActive(link);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-11 items-center rounded-full px-2.5 text-sm transition-colors duration-150 xl:px-4",
              active ? "bg-ink text-ink-foreground" : "hover:bg-muted",
            )}
          >
            {name}
            {badge}
          </Link>
        );
      })}
    </nav>
  );
}

/** The same places as a bar at the bottom of a phone. */
export function BottomBar({
  links,
  label,
  children,
}: {
  links: NavLink[];
  label: string;
  children?: ReactNode;
}) {
  const isActive = useIsActive(links);
  return (
    <nav
      aria-label={label}
      className="fixed inset-x-0 bottom-0 z-20 flex border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {links.map((link) => {
        const { href, label: name, Icon, badge } = link;
        const active = isActive(link);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-xs transition-transform duration-200 active:scale-95",
              active ? "font-semibold text-foreground" : "text-muted-foreground",
            )}
          >
            <Icon
              className={cn("size-6", active && "text-brand")}
              strokeWidth={active ? 2.25 : 1.75}
              aria-hidden="true"
            />
            <span className="max-w-full truncate px-1">{name}</span>
            {badge}
          </Link>
        );
      })}
      {children}
    </nav>
  );
}
