import type { ChannelPreference, InboxItem, Page } from "@hackfusion/shared";
import { read } from "@/lib/api/server";

export function listUpdates(cursor?: string) {
  const query = new URLSearchParams({ limit: "30" });
  if (cursor) query.set("cursor", cursor);
  return read<Page<InboxItem>>(`/notifications?${query}`);
}

export const listChannels = () =>
  read<ChannelPreference[]>("/notification-preferences");
