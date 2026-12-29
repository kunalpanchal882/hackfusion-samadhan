"use client";

import { useText } from "@/lib/i18n/text-provider";
import { useUnread } from "../store";

export function UnreadBadge() {
  const { text } = useText();
  const unread = useUnread((state) => state.unread);
  if (unread === 0) return null;
  return (
    <span className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground max-md:absolute max-md:top-1.5 max-md:left-1/2">
      {unread > 99 ? "99+" : unread}
      <span className="sr-only">{text.updates.unread}</span>
    </span>
  );
}
