"use client";

import { CountBadge } from "@/components/layout/count-badge";
import { useText } from "@/lib/i18n/text-provider";
import { useUnread } from "../store";

export function UnreadBadge() {
  const { text } = useText();
  const unread = useUnread((state) => state.unread);
  return <CountBadge count={unread} label={`${unread} ${text.updates.unread}`} />;
}
