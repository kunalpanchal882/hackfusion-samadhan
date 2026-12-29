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
  const links: NavLink[] =
    role === "ADMIN"
      ? [
          { href: "/admin", label: nav.overview, Icon: LayoutGridIcon },
          { href: "/admin/people", label: nav.people, Icon: UsersIcon },
          { href: "/admin/policies", label: nav.policy, Icon: FileTextIcon },
          { href: "/admin/activity", label: nav.activity, Icon: ActivityIcon },
          reports,
        ]
      : [
          { href: "/work", label: nav.today, Icon: SunIcon },
          { href: "/work/cases", label: nav.cases, Icon: ClipboardListIcon },
          { href: "/work/patterns", label: nav.patterns, Icon: RepeatIcon },
          { href: "/work/map", label: nav.map, Icon: MapIcon },
          ...(role === "OFFICER" ? [] : [reports]),
        ];
  const Nav = placement === "header" ? TopTabs : BottomBar;
  return <Nav links={links} label={text.app.name} />;
}
