"use client";

import type { InboxEvent } from "@hackfusion/shared";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { API_BASE } from "@/lib/api/client";
import { useUnread } from "../store";

/** Keeps the unread count and the open page current while the person is signed in. */
export function LiveUpdates() {
  const router = useRouter();
  useEffect(() => {
    let known: number | null = null;
    const stream = new EventSource(`${API_BASE}/notifications/stream`);
    stream.addEventListener("inbox", (event: MessageEvent<string>) => {
      const { unread } = JSON.parse(event.data) as InboxEvent;
      useUnread.setState({ unread });
      // The first event only reports the count. A later one means a case changed.
      if (known !== null && known !== unread) router.refresh();
      known = unread;
    });
    return () => {
      stream.close();
      useUnread.setState({ unread: 0 });
    };
  }, [router]);
  return null;
}
