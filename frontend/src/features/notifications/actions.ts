import type { ChannelPreference, ExternalChannel } from "@hackfusion/shared";
import { request } from "@/lib/api/client";

export const markRead = (id: string) =>
  request<void>(`/notifications/${id}/read`, { method: "POST" });

export const markAllRead = () =>
  request<void>("/notifications/read-all", { method: "POST" });

export const setChannel = (channel: ExternalChannel, enabled: boolean) =>
  request<ChannelPreference[]>("/notification-preferences", {
    method: "PUT",
    body: { channel, enabled },
  });

export const requestEmail = (email: string) =>
  request<void>("/me/email", { method: "POST", body: { email } });

export const confirmEmail = (email: string, token: string) =>
  request<void>("/me/email/confirm", { method: "POST", body: { email, token } });
