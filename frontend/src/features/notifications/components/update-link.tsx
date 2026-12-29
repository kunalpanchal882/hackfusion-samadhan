"use client";

import Link from "next/link";
import { useText } from "@/lib/i18n/text-provider";
import { cn } from "@/lib/utils";
import { markRead } from "../actions";

/** Opening an update also marks it as read. */
export function UpdateLink({
  id,
  grievanceId,
  title,
  body,
  date,
  unread,
}: {
  id: string;
  grievanceId: string | null;
  title: string;
  body: string;
  date: string;
  unread: boolean;
}) {
  const { text } = useText();
  return (
    <Link
      href={grievanceId ? `/complaints/${grievanceId}` : "/complaints"}
      onClick={() => {
        // The next live event corrects the count if this one fails.
        if (unread) void markRead(id).catch(() => null);
      }}
      className="-mx-3 flex gap-3 rounded-xl px-3 py-4 transition-colors duration-200 hover:bg-muted"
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
