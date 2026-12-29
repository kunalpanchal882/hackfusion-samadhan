import { create } from "zustand";

/** Pushed by the live stream. Shown in the header and in the bar at the bottom. */
export const useUnread = create<{ unread: number }>(() => ({ unread: 0 }));
