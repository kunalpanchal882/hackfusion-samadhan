"use client";

import {
  BellIcon,
  ClipboardListIcon,
  HouseIcon,
  UserRoundIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { useText } from "@/lib/i18n/text-provider";
import { BottomBar, type NavLink, TopTabs } from "./nav-links";

/** The account menu holds the profile on larger screens. */
export function CitizenNav({
  placement,
  updatesBadge,
}: {
  placement: "header" | "bottom";
  updatesBadge: ReactNode;
}) {
  const { text } = useText();
  const links: NavLink[] = [
    // Writing starts at home and goes on in the chat, so both are one place.
    { href: "/", label: text.nav.home, Icon: HouseIcon, also: "/report" },
    { href: "/complaints", label: text.nav.complaints, Icon: ClipboardListIcon },
    { href: "/updates", label: text.nav.updates, Icon: BellIcon, badge: updatesBadge },
  ];
  if (placement === "header") return <TopTabs links={links} label={text.app.name} />;
  return (
    <BottomBar
      links={[...links, { href: "/profile", label: text.nav.profile, Icon: UserRoundIcon }]}
      label={text.app.name}
    />
  );
}
