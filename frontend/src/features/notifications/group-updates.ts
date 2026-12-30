import type { InboxItem } from "@hackfusion/shared";

export interface UpdateGroup {
  key: string;
  /** Null for updates that are not about a complaint. */
  about: InboxItem["case"];
  /** Newest first. Of a repeated reminder only the newest one is left. */
  items: InboxItem[];
  unread: string[];
}

/** Updates of one complaint together, the complaint with the newest update first. */
export function groupUpdates(items: InboxItem[]): UpdateGroup[] {
  const groups = new Map<string, UpdateGroup>();
  for (const item of items) {
    const key = item.grievanceId ?? "general";
    const group = groups.get(key) ?? { key, about: item.case, items: [], unread: [] };
    groups.set(key, group);
    if (!item.readAt) group.unread.push(item.id);
    const repeated = group.items.some(
      ({ topic, body }) => topic === item.topic && body === item.body,
    );
    if (!repeated) group.items.push(item);
  }
  return [...groups.values()];
}
