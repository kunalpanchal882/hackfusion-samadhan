"use client";

import { ChevronRightIcon } from "lucide-react";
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
      className="-mx-2 flex items-center justify-between gap-3 rounded-xl px-2 py-3 transition-colors duration-200 hover:bg-muted"
    >
      <span className="min-w-0">
        <span className={cn("flex flex-wrap items-center gap-x-2 gap-y-0.5 font-semibold", unread && "text-link")}>
          <span className="wrap-anywhere">{title}</span>
          {unread && <span className="rounded-full bg-brand-tint px-2 py-0.5 text-xs">{text.updates.unread}</span>}
        </span>
        <span className="mt-1 block text-sm wrap-anywhere">{body}</span>
        <span className="mt-1 block text-xs text-muted-foreground">{date}</span>
      </span>
      <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </Link>
  );
}
