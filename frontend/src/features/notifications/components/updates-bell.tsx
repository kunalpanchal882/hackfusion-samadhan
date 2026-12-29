"use client";

import { BellIcon } from "lucide-react";
import Link from "next/link";
import { useText } from "@/lib/i18n/text-provider";
import { useUnread } from "../store";

export function UpdatesBell() {
  const { text } = useText();
  const unread = useUnread((state) => state.unread);
  return (
    <Link
      href="/work/updates"
      className="relative flex size-11 items-center justify-center rounded-full transition-colors duration-200 hover:bg-muted lg:hidden"
    >
      <BellIcon className="size-5" aria-hidden="true" />
      <span className="sr-only">{text.nav.updates}</span>
      {unread > 0 && (
        <span className="absolute top-1 right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-semibold text-primary-foreground">
          {unread > 99 ? "99+" : unread}
          <span className="sr-only">{text.updates.unread}</span>
        </span>
      )}
    </Link>
  );
}
