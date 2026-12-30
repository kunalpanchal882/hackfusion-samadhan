import type { CurrentConversation } from "@hackfusion/shared";
import { useEffect, useEffectEvent } from "react";
import { useConversationChanges } from "@/lib/conversation-changes";
import { loadConversation } from "../actions";
import type { ReportSession } from "../report-session";

/** During a voice call the server writes the messages and the draft. This brings them here. */
export function useServerChanges(
  session: ReportSession,
  onChange: (current: CurrentConversation) => void,
) {
  const reload = useEffectEvent(async (conversationId: string | null, count: number) => {
    const open = await session.startedId();
    if (!open || open !== conversationId) return;
    const current = await loadConversation(open).catch(() => null);
    // A newer change loads everything again. Its answer must not be replaced by this older one.
    if (!current || count !== useConversationChanges.getState().count) return;
    onChange(current);
  });
  useEffect(
    () =>
      useConversationChanges.subscribe(
        ({ conversationId, count }) => void reload(conversationId, count),
      ),
    [],
  );
}
