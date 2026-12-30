import type {
  BrokenPolicy,
  CategorySettings,
  ClockState,
  CreateStaffInput,
  CreateStaffResponse,
  ImportPolicyInput,
  PolicyImportResult,
  SuppliedVersion,
  UpdateStaffInput,
  User,
  WhatsAppLink,
} from "@hackfusion/shared";
import { request } from "@/lib/api/client";

export const createStaff = (input: CreateStaffInput) =>
  request<CreateStaffResponse>("/admin/users", { method: "POST", body: input });

export const updateStaff = (id: string, input: UpdateStaffInput) =>
  request<User>(`/admin/users/${id}`, { method: "PATCH", body: input });

export const importPolicy = (input: ImportPolicyInput) =>
  request<PolicyImportResult>("/admin/policies", { method: "POST", body: input });

/** Uses the files that come with the project. */
export const activatePolicy = (version: SuppliedVersion) =>
  request<PolicyImportResult>(`/admin/policies/${version}/activate`, { method: "POST" });

/** Always refused, because each of these files has a mistake. */
export const tryBrokenPolicy = (mistake: BrokenPolicy) =>
  request<PolicyImportResult>(`/admin/policies/broken-v3/${mistake}`, { method: "POST" });

export const setThreshold = (id: string, confidenceThreshold: number | null) =>
  request<CategorySettings>(`/admin/categories/${id}`, {
    method: "PATCH",
    body: { confidenceThreshold },
  });

/** Null returns to real time. */
export const setClock = (now: string | null) =>
  request<ClockState>("/admin/clock", { method: "PUT", body: { now } });

export const checkDeadlines = () =>
  request<unknown>("/admin/deadline-checks", { method: "POST" });

export const resendMessage = (id: string) =>
  request<unknown>(`/admin/deliveries/${id}/retry`, { method: "POST" });

export const linkWhatsApp = () =>
  request<WhatsAppLink>("/admin/whatsapp/link", { method: "POST" });

export const unlinkWhatsApp = () =>
  request<WhatsAppLink>("/admin/whatsapp/link", { method: "DELETE" });
