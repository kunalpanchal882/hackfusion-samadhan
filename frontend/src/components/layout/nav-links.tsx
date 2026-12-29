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
}

/** The first screen of a section is not active on the screens below it. */
function useIsActive(links: NavLink[]) {
  const pathname = usePathname();
  const longest = links
    .filter(({ href }) => pathname === href || pathname.startsWith(`${href}/`))
    .toSorted((a, b) => b.href.length - a.href.length)[0];
  return (href: string) => longest?.href === href;
}

/** Tabs in the centre of the header, with a line under the open one. */
export function TopTabs({ links, label }: { links: NavLink[]; label: string }) {
  const isActive = useIsActive(links);
  return (
    <nav aria-label={label} className="hidden h-full gap-1 md:flex lg:gap-3">
      {links.map(({ href, label: name, Icon, badge }) => {
        const active = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group relative flex items-center gap-2 px-2.5 text-sm font-semibold transition-colors duration-200 lg:text-base",
              active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon
              className="hidden size-6 transition-transform duration-300 ease-enter group-hover:scale-110 lg:block"
              strokeWidth={active ? 2 : 1.5}
              aria-hidden="true"
            />
            {name}
            {badge}
            <span
              className={cn(
                "absolute inset-x-2.5 bottom-0 h-0.5 origin-center rounded-full bg-foreground transition-transform duration-300 ease-enter",
                active ? "scale-x-100" : "scale-x-0",
              )}
              aria-hidden="true"
            />
          </Link>
        );
      })}
    </nav>
  );
}

/** The same places as a bar at the bottom of a phone. */
export function BottomBar({ links, label }: { links: NavLink[]; label: string }) {
  const isActive = useIsActive(links);
  return (
    <nav
      aria-label={label}
      className="fixed inset-x-0 bottom-0 z-20 flex border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {links.map(({ href, label: name, Icon, badge }) => {
        const active = isActive(href);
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
    </nav>
  );
}
