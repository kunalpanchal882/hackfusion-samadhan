import { z } from "zod";
import { emailSchema } from "./auth.js";

export const externalChannelSchema = z.enum(["WHATSAPP", "SMS", "EMAIL"]);
export type ExternalChannel = z.infer<typeof externalChannelSchema>;

export const listNotificationsSchema = z.object({
  filter: z.enum(["all", "unread"]).default("all"),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export interface InboxItem {
  id: string;
  topic: string;
  grievanceId: string | null;
  /** What the complaint is about, to group its updates. */
  case: { reference: string | null; subcategory: string | null } | null;
  title: string;
  body: string;
  createdAt: string;
  readAt: string | null;
}

/** Data of the `inbox` event on the live stream. Refetch the list when it arrives. */
export interface InboxEvent {
  unread: number;
}

export interface ChannelPreference {
  channel: ExternalChannel;
  enabled: boolean;
  /** False when this server cannot send on the channel yet. */
  available: boolean;
  /** Partly hidden, such as "••••3210". Null until the citizen adds and confirms one. */
  destination: string | null;
}

export const setPreferenceSchema = z.object({
  channel: externalChannelSchema,
  enabled: z.boolean(),
});

export const requestEmailSchema = z.object({ email: emailSchema });
export const confirmEmailSchema = z.object({
  email: emailSchema,
  token: z.string().min(1).max(128),
});

export const listDeliveriesSchema = z.object({
  status: z.enum(["QUEUED", "PROCESSING", "SENT", "FAILED", "SUPPRESSED"]).default("FAILED"),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export interface DeliveryItem {
  id: string;
  channel: ExternalChannel;
  topic: string;
  status: string;
  retryCount: number;
  lastError: string | null;
  createdAt: string;
}
