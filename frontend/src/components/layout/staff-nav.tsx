"use client";

import { EllipsisIcon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { StaffRole } from "@hackfusion/shared";
import {
  ActivityIcon,
  ChartNoAxesColumnIcon,
  ClipboardListIcon,
  FileTextIcon,
  MapIcon,
  RepeatIcon,
  SunIcon,
  UsersIcon,
} from "lucide-react";
import { useText } from "@/lib/i18n/text-provider";
import { fill } from "@/lib/i18n/language";
import { CountBadge } from "./count-badge";
import { BottomBar, type NavLink, TopTabs } from "./nav-links";

/** Each role sees the screens it works with. Updates sit behind the bell in the header. */
export function StaffNav({ placement, role, waitingMatches = 0 }: {
  placement: "header" | "bottom";
  role: StaffRole;
  /** Reports that may be the same problem, and wait for a person to decide. */
  waitingMatches?: number;
}) {
  const { text } = useText();
  const pathname = usePathname();
  const router = useRouter();
  const { nav } = text.staff;
  const reports: NavLink = {
    href: "/work/reports",
    label: nav.reports,
    Icon: ChartNoAxesColumnIcon,
  };
  const cases: NavLink = { href: "/work/cases", label: nav.cases, Icon: ClipboardListIcon };
  const map: NavLink = { href: "/work/map", label: nav.map, Icon: MapIcon };
  const policy: NavLink = { href: "/admin/policies", label: nav.policy, Icon: FileTextIcon };
  const activity: NavLink = { href: "/admin/activity", label: nav.activity, Icon: ActivityIcon };
  const links: NavLink[] =
    role === "ADMIN"
      ? [
          cases,
          map,
          { href: "/admin/people", label: nav.people, Icon: UsersIcon },
          policy,
          activity,
          reports,
        ]
      : [
          { href: "/work", label: nav.today, Icon: SunIcon },
          cases,
          {
            href: "/work/patterns",
            label: nav.patterns,
            Icon: RepeatIcon,
            badge: (
              <CountBadge
                count={waitingMatches}
                label={fill(text.staff.group.toDecide, { count: String(waitingMatches) })}
              />
            ),
          },
          map,
          ...(role === "OFFICER" ? [] : [reports]),
        ];
  if (placement === "header") return <TopTabs links={links} label={text.app.name} />;
  if (role !== "ADMIN") return <BottomBar links={links} label={text.app.name} />;
  const extra = links.slice(4);
  const current = extra.find(({ href }) => href === pathname);
  return (
    <BottomBar links={links.slice(0, 4)} label={text.app.name}>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-current={current ? "page" : undefined}
          className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1 text-xs text-muted-foreground aria-[current=page]:font-semibold aria-[current=page]:text-link"
        >
          <EllipsisIcon aria-hidden="true" />
          {text.common.moreMenu}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" side="top">
          {extra.map(({ href, label, Icon }) => (
            <DropdownMenuItem
              key={href}
              className="min-h-11"
              aria-current={href === pathname ? "page" : undefined}
              onClick={() => router.push(href)}
            >
              <Icon aria-hidden="true" />
              {label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </BottomBar>
  );
}
