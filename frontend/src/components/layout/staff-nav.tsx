"use client";

import type { StaffRole } from "@hackfusion/shared";
import {
  ActivityIcon,
  ChartNoAxesColumnIcon,
  ClipboardListIcon,
  FileTextIcon,
  LayoutGridIcon,
  MapIcon,
  RepeatIcon,
  SunIcon,
  UsersIcon,
} from "lucide-react";
import { useText } from "@/lib/i18n/text-provider";
import { BottomBar, type NavLink, TopTabs } from "./nav-links";

/** Each role sees the screens it works with. Updates sit behind the bell in the header. */
export function StaffNav({
  placement,
  role,
}: {
  placement: "header" | "bottom";
  role: StaffRole;
}) {
  const { text } = useText();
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
          { href: "/admin", label: nav.overview, Icon: LayoutGridIcon },
          cases,
          map,
          { href: "/admin/people", label: nav.people, Icon: UsersIcon },
          // A phone has room for five. These two are in the account menu there.
          ...(placement === "header" ? [policy, activity] : []),
          reports,
        ]
      : [
          { href: "/work", label: nav.today, Icon: SunIcon },
          cases,
          { href: "/work/patterns", label: nav.patterns, Icon: RepeatIcon },
          map,
          ...(role === "OFFICER" ? [] : [reports]),
        ];
  const Nav = placement === "header" ? TopTabs : BottomBar;
  return <Nav links={links} label={text.app.name} />;
}
