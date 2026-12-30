import { create } from "zustand";

/**
 * The conversation that the server changed last, for example during a voice call. The live stream
 * writes it and the open report page listens, so both share one connection.
 */
export const useConversationChanges = create<{ conversationId: string | null; count: number }>(
  () => ({ conversationId: null, count: 0 }),
);

export const conversationChanged = (conversationId: string) =>
  useConversationChanges.setState(({ count }) => ({ conversationId, count: count + 1 }));
