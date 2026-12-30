import type { CurrentConversation } from "@hackfusion/shared";
import { useEffect, useEffectEvent } from "react";
import { useConversationChanges } from "@/lib/conversation-changes";
import { loadCurrent } from "../actions";
import type { ReportSession } from "../report-session";

/** During a voice call the server writes the messages and the draft. This brings them here. */
export function useServerChanges(
  session: ReportSession,
  onChange: (current: CurrentConversation) => void,
) {
  const reload = useEffectEvent(async (count: number) => {
    const current = await loadCurrent().catch(() => null);
    // A newer change loads everything again. Its answer must not be replaced by this older one.
    if (!current || count !== useConversationChanges.getState().count) return;
    if (current.conversation?.id === (await session.conversationId())) onChange(current);
  });
  useEffect(() => useConversationChanges.subscribe(({ count }) => void reload(count)), []);
}
