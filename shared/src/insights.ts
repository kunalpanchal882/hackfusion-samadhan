import { z } from "zod";
import type { CaseStatus, Priority } from "./cases.js";
import { prioritySchema } from "./cases.js";
import type { Person } from "./tasks.js";

// Related reports

export const matchPairSchema = z.object({
  sourceId: z.string().min(1),
  candidateId: z.string().min(1),
});

export interface MatchedReport {
  id: string;
  reference: string | null;
  status: CaseStatus;
  description: string | null;
  taluka: string | null;
  locality: string | null;
  submittedAt: string | null;
  incidentId: string | null;
}

export interface DuplicateMatch {
  sourceId: string;
  candidateId: string;
  score: number;
  /** From 0 to 1: how much the two texts mean the same. */
  likeness: number;
  /** False when nobody can tell from the names. Other places are never matched. */
  samePlace: boolean;
  hoursApart: number;
  reports: [MatchedReport, MatchedReport];
}

export interface Incident {
  id: string;
  summary: string;
  taluka: string;
  locality: string | null;
  startedAt: string;
  reports: GroupedReport[];
}

export interface GroupedReport extends Omit<MatchedReport, "description"> {
  dueAt: string | null;
  overdue: boolean;
  /** False for a case of another department, which answers "not found". */
  canOpen: boolean;
  /** This person may report the fix of this case now. */
  canFinish: boolean;
}

/** Why a report of a group stays open. */
export type StaysOpenReason = "PROTECTED" | "REVIEW" | "NOT_YOURS" | "TASKS" | "PHOTOS";

/** One fix, reported for every case of a group that this person leads. */
export interface GroupFinished {
  finished: { id: string; reference: string | null }[];
  open: { id: string; reference: string | null; reason: StaysOpenReason }[];
}

// Hotspots

export const checkHotspotSchema = z.object({
  taluka: z.string().min(1),
  locality: z.string().min(1),
  problemGroup: z.enum(["underground", "electricity", "waste"]),
});
export const decideHotspotSchema = z.object({
  approve: z.boolean(),
  note: z.string().trim().min(5).max(500),
});
export const listHotspotsSchema = z.object({
  status: z.enum(["PROPOSED", "INSPECTION_APPROVED", "DISMISSED"]).default("PROPOSED"),
});

export interface HotspotOccurrence {
  startedOn: string;
  repairedOn: string | null;
  cases: { id: string; reference: string; category: string; reportedOn: string }[];
}

export interface HotspotCheck {
  recurring: boolean;
  reason: string;
  occurrences: HotspotOccurrence[];
}

export interface Hotspot {
  id: string;
  taluka: string;
  locality: string;
  problemGroup: string;
  status: "PROPOSED" | "INSPECTION_APPROVED" | "DISMISSED";
  possibleCause: string;
  uncertainty: string;
  proposedInspection: string;
  cases: { occurrence: number; reference: string; occurredOn: string }[];
  reviewer: Person | null;
  reviewNote: string | null;
  createdAt: string;
}

// Map and reports

export const mapFilterSchema = z.object({
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  taluka: z.string().optional(),
  departmentId: z.string().optional(),
  categoryId: z.string().optional(),
  priority: prioritySchema.optional(),
  state: z.enum(["all", "open", "overdue"]).default("all"),
});
export type MapFilter = z.output<typeof mapFilterSchema>;

export interface MapArea {
  /** Null for cases without a known place. */
  taluka: string | null;
  locality: string | null;
  /** Centre of the village or town, or the middle of the taluka. Never an address. */
  latitude: number | null;
  longitude: number | null;
  /** False when the village is not known, so the position is only the middle of the taluka. */
  atVillage: boolean;
  reports: number;
  /** Distinct problems. Several reports of one incident count once. */
  incidents: number;
  openIncidents: number;
  /** Null for the public. */
  overdueIncidents: number | null;
  oldestOpenAt: string | null;
  topCategories: string[];
}

export interface MapResult {
  areas: MapArea[];
  /** The middle of every taluka, for its name on the map. */
  places: { taluka: string; latitude: number; longitude: number }[];
  /** Protected cases in the selection. They are never placed on the map. Null for the public. */
  protectedCases: number | null;
}

export const reportRangeSchema = z.object({
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
});
export type ReportRange = z.output<typeof reportRangeSchema>;

export interface Performance {
  submitted: number;
  open: number;
  overdue: number;
  finished: number;
  escalated: number;
  disputed: number;
  /** From 0 to 1. Null when no case has reached its deadline or a fix. */
  onTimeShare: number | null;
  medianHoursToFix: number | null;
}

export interface PerformanceReport {
  total: Performance;
  byDepartment: ({ id: string; name: string } & Performance)[];
  byCategory: ({ id: string; name: string } & Performance)[];
  byTaluka: ({ name: string } & Performance)[];
}

export interface OfficerWorkload {
  officer: Person;
  departmentId: string | null;
  openTasks: number;
  overdueTasks: number;
  finishedLast30Days: number;
}

// Catalogue and administration

export interface Department {
  id: string;
  name: string;
  serviceScope: string;
}

export interface Category {
  id: string;
  category: string;
  subcategory: string;
}

export interface CategorySettings extends Category {
  departmentId: string;
  slaDays: number;
  sensitive: boolean;
  identityHiding: boolean;
  defaultPriority: Priority;
  autoResolutionAllowed: boolean;
  confidenceThreshold: number | null;
  active: boolean;
}

export const setThresholdSchema = z.object({
  /** Null sends every case of the category to a person. */
  confidenceThreshold: z.number().min(0.5).max(1).nullable(),
});

export const listAuditSchema = z.object({
  action: z.string().max(60).optional(),
  grievanceId: z.string().optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export interface AuditEntry {
  id: string;
  at: string;
  actor: "AI_SYSTEM" | "HUMAN_OFFICER" | "CITIZEN" | "SYSTEM";
  user: Person | null;
  action: string;
  entityType: string;
  entityId: string;
  /** The complaint number, when the entry is about a case. */
  reference: string | null;
  /** The account that was changed, when the entry is about one. */
  person: string | null;
  summary: string;
}

export const listAgentRunsSchema = z.object({
  status: z.enum(["QUEUED", "RUNNING", "SUCCEEDED", "FAILED"]).optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export interface AgentRunItem {
  id: string;
  trigger: string;
  status: string;
  error: string | null;
  traceId: string | null;
  createdAt: string;
  durationMs: number | null;
  steps: {
    agent: string;
    model: string | null;
    inputTokens: number | null;
    outputTokens: number | null;
    rule: string | null;
  }[];
}

export type IntegrationName =
  | "SMS"
  | "Email"
  | "WhatsApp"
  | "Phone calls"
  | "Assistant"
  | "Live voice"
  | "Similar case search"
  | "Tracing";

export interface IntegrationStatus {
  /** A fixed key. The screen shows it in the reader's language. */
  name: IntegrationName;
  /** "live" can reach the real service, "mock" only logs, "off" has no setup. */
  mode: "live" | "mock" | "off";
  detail: string | null;
  /** Messages that could not be delivered. */
  failed: number;
}

export interface ClockState {
  now: string;
  /** True while the demo clock runs apart from real time. */
  simulated: boolean;
  /** False when this server does not allow moving the clock. */
  enabled: boolean;
}

/** The WhatsApp account that Samadhan sends from. */
export interface WhatsAppLink {
  /** "mock" only logs. "unlinked" needs an admin to scan a code. */
  state: "off" | "mock" | "unlinked" | "scan" | "connecting" | "connected";
  /** Text of the QR code to draw while `state` is "scan". A new one replaces it every few seconds. */
  qr: string | null;
  /** Number of the linked account. */
  phone: string | null;
  /** Why the last link ended, when an admin must act. */
  problem: "logged_out" | "refused" | "used_elsewhere" | "code_expired" | null;
}
