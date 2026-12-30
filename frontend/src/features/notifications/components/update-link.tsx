"use client";

import type { Route } from "next";
import Link from "next/link";
import { useText } from "@/lib/i18n/text-provider";
import { cn } from "@/lib/utils";
import { markRead } from "../actions";

/** Opening an update also marks it as read. */
export function UpdateLink({
  unreadIds,
  href,
  title,
  body,
  date,
}: {
  /** Marked as read when it opens. */
  unreadIds: string[];
  href: Route;
  title: string;
  body: string;
  date: string;
}) {
  const { text } = useText();
  const unread = unreadIds.length > 0;
  return (
    <Link
      href={href}
      onClick={() => {
        // The next live event corrects the count if this one fails.
        for (const id of unreadIds) void markRead(id).catch(() => null);
      }}
      className="-mx-3 flex gap-3 rounded-xl px-3 py-3 transition-colors duration-200 hover:bg-muted"
    >
      <span
        className={cn(
          "mt-2 size-2 shrink-0 rounded-full",
          unread ? "bg-primary" : "bg-transparent",
        )}
        aria-hidden="true"
      />
      <span className="min-w-0">
        <span className={cn("block", unread && "font-semibold")}>
          {title}
          {unread && <span className="sr-only"> ({text.updates.unread})</span>}
        </span>
        <span className="mt-1 block text-sm break-words">{body}</span>
        <span className="mt-1 block text-sm text-muted-foreground">{date}</span>
      </span>
    </Link>
  );
}
