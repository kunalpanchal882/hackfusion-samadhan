import type {
  AgentRunItem,
  AuditEntry,
  CategorySettings,
  ClockState,
  DeliveryItem,
  Department,
  IntegrationStatus,
  Page,
  PolicyLog,
  StaffRole,
  User,
  WhatsAppLink,
} from "@hackfusion/shared";
import { cache } from "react";
import { read } from "@/lib/api/server";

export const STAFF_ROLES = ["OFFICER", "SUPERVISOR", "SENIOR_OFFICER", "ADMIN"] as const;

export interface PeopleQuery {
  role: StaffRole;
  departmentId?: string;
  search?: string;
  cursor?: string;
}

type Params = Record<string, string | string[] | undefined>;
const one = (value: Params[string]) => (typeof value === "string" && value ? value : undefined);

export const toPeopleQuery = (params: Params): PeopleQuery => ({
  role: STAFF_ROLES.find((role) => role === params.role) ?? "OFFICER",
  departmentId: one(params.departmentId),
  search: one(params.search),
  cursor: one(params.cursor),
});

export const ACTIVITY_VIEWS = ["audit", "aiRuns", "failedMessages"] as const;
export type ActivityView = (typeof ACTIVITY_VIEWS)[number];

export function toActivityView(value: unknown): ActivityView {
  return ACTIVITY_VIEWS.find((view) => view === value) ?? "audit";
}

function page<T>(path: string, query: Record<string, string | undefined>) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) if (value) params.set(name, value);
  return read<Page<T>>(`${path}?${params}`);
}

export const listStaff = (query: PeopleQuery) => page<User>("/admin/users", { ...query });

export const listAudit = (cursor?: string) =>
  page<AuditEntry>("/admin/audit", { cursor });

export const listAgentRuns = (cursor?: string) =>
  page<AgentRunItem>("/admin/agent-runs", { cursor });

export const listFailedMessages = (cursor?: string) =>
  page<DeliveryItem>("/admin/deliveries", { status: "FAILED", cursor });

export const getIntegrations = () => read<IntegrationStatus[]>("/admin/integrations");
export const getWhatsApp = cache(() => read<WhatsAppLink>("/admin/whatsapp"));
export const getClock = () => read<ClockState>("/admin/clock");
export const getPolicyLog = () => read<PolicyLog>("/admin/policies");
export const getCategorySettings = () => read<CategorySettings[]>("/admin/categories");
export const getDepartments = cache(() => read<Department[]>("/departments"));
