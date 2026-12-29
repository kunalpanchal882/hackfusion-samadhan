"use client";

import { BellIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { SideLink } from "@/components/layout/side-link";
import { useText } from "@/lib/i18n/text-provider";
import { UnreadBadge } from "./unread-badge";

export function SideUpdates() {
  const { text } = useText();
  return (
    <SideLink
      href="/work/updates"
      Icon={BellIcon}
      active={usePathname() === "/work/updates"}
      end={<UnreadBadge />}
    >
      {text.nav.updates}
    </SideLink>
  );
}
