import type { CurrentConversation } from "@hackfusion/shared";
import type { Route } from "next";
import { uuid } from "@/lib/uuid";

/** Reopen the same draft in the review pane, including after a guest signs in. */
export function reviewAddress(chat: string): Route {
  return `/report?chat=${encodeURIComponent(chat)}&review=1`;
}

const UUID = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i;

/**
 * Every chat has its own address, so a refresh stays in it and a new problem never lands in an old
 * one. Returns where to go instead, or null when `chat` can be shown.
 */
export function reportAddress(
  chat: string | null,
  topic: string | null,
  { conversation, finished }: CurrentConversation,
): Route | null {
  if (chat && !finished && (conversation || UUID.test(chat))) return null;
  // A chosen topic is a new problem. The plain address goes on with the latest unfinished one.
  const latest = chat || topic ? null : conversation?.id;
  const query = new URLSearchParams({ chat: latest ?? uuid(), ...(topic && { topic }) });
  return `/report?${query}`;
}
