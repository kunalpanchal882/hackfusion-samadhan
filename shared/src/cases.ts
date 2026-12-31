import { z } from "zod";
import { languageSchema, phoneSchema, type Language } from "./auth.js";
import type { IntakeQuestion } from "./policy.js";
import type { Person } from "./tasks.js";

export const prioritySchema = z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]);
export type Priority = z.infer<typeof prioritySchema>;

export type CaseStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "HUMAN_REVIEW"
  | "ASSIGNED"
  | "IN_PROGRESS"
  | "RESOLVED"
  | "REOPENED"
  | "CLOSED"
  | "CANCELLED";

export const answersSchema = z.record(
  z.string().max(60),
  z.union([z.string().max(500), z.number(), z.boolean()]),
);

export const draftFieldsSchema = z
  .object({
    description: z.string().trim().max(5000),
    categoryId: z.string().min(1).max(40),
    taluka: z.string().trim().min(1).max(80),
    locality: z.string().trim().max(120),
    affectedPopulation: z.number().int().min(1).max(10_000_000),
    /** Merged into the saved answers. */
    answers: answersSchema,
  })
  .partial();
export type DraftFields = z.infer<typeof draftFieldsSchema>;

export const createDraftSchema = draftFieldsSchema.extend({
  /** Chosen by the device before sending. Repeating it returns the same draft. */
  clientSubmissionId: z.uuid(),
  conversationId: z.string().optional(),
  language: languageSchema.default("EN"),
});
export type CreateDraftInput = z.input<typeof createDraftSchema>;

/** The version the citizen reviewed. A later edit makes it stale. */
export const submitDraftSchema = z.object({ draftVersion: z.number().int().min(1) });
/** Sends a very urgent draft before the phone is checked. */
export const submitUrgentSchema = submitDraftSchema.extend({ phone: phoneSchema });
export const giveAnswersSchema = z.object({ answers: answersSchema });

export const createConversationSchema = z.object({
  language: languageSchema.default("EN"),
  /** Chosen by the device for a new chat, so its address works before anything is saved. */
  id: z.uuid().optional(),
});
/** Which conversation to open: its own ID or that of its complaint. Without both, the latest unfinished one. */
export const openConversationSchema = z.object({
  id: z.string().min(1).max(40).optional(),
  caseId: z.string().min(1).max(40).optional(),
});
export type OpenConversation = z.output<typeof openConversationSchema>;
export const addMessageSchema = z.object({
  content: z.string().trim().min(1).max(5000),
  /** Chosen by the device, so a retry does not repeat the message. */
  clientMessageId: z.uuid(),
});

export const reviewCaseSchema = z.object({
  /** Set to correct the category. The policy then picks the department and deadline again. */
  categoryId: z.string().min(1).max(40).optional(),
  priority: prioritySchema.optional(),
  note: z.string().trim().min(5).max(500),
});
export const publicUpdateSchema = z.object({ update: z.string().trim().min(5).max(1000) });
export const resolveCaseSchema = z.object({ description: z.string().trim().min(10).max(2000) });
export const respondToResolutionSchema = z.object({
  resolutionId: z.string().min(1),
  response: z.enum(["CONFIRM", "DISPUTE"]),
  feedback: z.string().trim().max(1000).optional(),
});

export const attachmentPurposeSchema = z.enum([
  "COMPLAINT",
  "EVIDENCE",
  "BEFORE_RESOLUTION",
  "AFTER_RESOLUTION",
]);
export const uploadSchema = z.object({
  purpose: attachmentPurposeSchema,
  taskId: z.string().optional(),
});

export const listCasesSchema = z.object({
  /** "open" leaves out drafts and finished cases. */
  filter: z.enum(["all", "drafts", "open", "resolved", "closed"]).default("all"),
  taluka: z.string().optional(),
  locality: z.string().optional(),
  /** Part of a complaint number, a place, a category or the text of the complaint. */
  search: z.string().trim().max(80).optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

export interface Conversation {
  id: string;
  language: Language;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: "CITIZEN" | "ASSISTANT" | "OFFICER" | "SYSTEM";
  content: string | null;
  createdAt: string;
}

/** What the report page needs to continue where the citizen left off. */
export interface CurrentConversation {
  conversation: Conversation | null;
  messages: ChatMessage[];
  draft: CaseDetail | null;
  /** Its complaint was sent or deleted. The next complaint needs a new conversation. */
  finished: boolean;
}

/** How a complaint reached us, or how a message travels. */
export type CommunicationChannel = "WEB" | "PHONE_CALL" | "WHATSAPP" | "SMS" | "EMAIL";

/** Reports of one problem that a person linked. Every report keeps its own reference and deadline. */
export interface CaseGroup {
  id: string;
  /** All linked reports, this one included. At least two. */
  reports: number;
}

export interface CaseSummary {
  id: string;
  reference: string | null;
  status: CaseStatus;
  /** Where the citizen sent it from. */
  source: CommunicationChannel;
  /** The start of the complaint, to tell cases apart. Null for protected cases. */
  excerpt: string | null;
  category: { id: string; category: string; subcategory: string } | null;
  taluka: string | null;
  locality: string | null;
  /** Leads the case. */
  department: { id: string; name: string } | null;
  /** Everyone with a task on it, the lead first. Empty for a draft. */
  departments: CaseDepartment[];
  priority: Priority | null;
  /** First picture the citizen sent, for cards. Null for protected cases. */
  photoId: string | null;
  submittedAt: string | null;
  dueAt: string | null;
  overdue: boolean;
  /** Still in time, but the last day in India. */
  dueToday: boolean;
  escalationLevel: EscalationLevel;
  /** Deadline of the current escalation level, once escalated. */
  escalationDueAt: string | null;
  /** Staff only. */
  group: CaseGroup | null;
}

export interface CaseAttachment {
  id: string;
  purpose: z.infer<typeof attachmentPurposeSchema>;
  /** Added by a department, not by the citizen. */
  fromStaff: boolean;
  taskId: string | null;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

/** What one department still does for a case. A case can need several. */
export interface CaseDepartment {
  id: string;
  name: string;
  /** Leads the case and reports the fix. */
  lead: boolean;
  progress: "WAITING" | "NOT_STARTED" | "IN_PROGRESS" | "DONE";
  dueAt: string;
}

/** Why a case went to someone with more authority. */
export type EscalationCause = "LATE" | "NOT_FIXED";

export type EscalationLevel = "OFFICER" | "SUPERVISOR" | "SENIOR_OFFICER";

export interface CaseDetail extends CaseSummary {
  draftVersion: number;
  description: string | null;
  affectedPopulation: number | null;
  answers: Record<string, string | number | boolean>;
  /** Basic fields a draft still needs before submission. */
  missingBasics: ("description" | "categoryId" | "taluka")[];
  /** Required questions without a valid answer. */
  openQuestions: IntakeQuestion[];
  /** True for a draft the citizen may submit now. Very urgent ones may skip questions. */
  readyToSubmit: boolean;
  /** Danger to people. It may be sent before the phone is checked. */
  veryUrgent: boolean;
  identityProtected: boolean;
  /** Why it was raised the last time. */
  escalationCause: EscalationCause | null;
  resolution: {
    id: string;
    description: string;
    resolvedAt: string;
    response: "CONFIRM" | "DISPUTE" | null;
  } | null;
  attachments: CaseAttachment[];
  staff: {
    /** Null when the case is identity-protected. */
    citizen: { name: string | null; phone: string | null } | null;
    /** False when a very urgent complaint was sent and the code was never entered. */
    phoneVerified: boolean;
    officer: Person | null;
    escalationOwner: Person | null;
    reviewRequired: boolean;
    evidenceMode: "BEFORE_AFTER" | "OFFICER_NOTE" | null;
    attentionReason: string | null;
  } | null;
}

export type HistoryEvent =
  | "REGISTERED"
  | "CHECKED"
  | "IN_REVIEW"
  | "REVIEWED"
  | "MOVED"
  | "DEPARTMENT_ADDED"
  | "DEPARTMENT_STARTED"
  | "DEPARTMENT_FINISHED"
  | "OFFICER_CHANGED"
  | "PUBLIC_UPDATE"
  | "DETAILS_ADDED"
  | "DEADLINE_CHANGED"
  | "RULES_CHANGED"
  | "ORDER_SETTLED"
  | "ESCALATED"
  | "FLAGGED"
  | "GROUPED"
  | "UNGROUPED"
  | "RESOLVED"
  | "CLOSED"
  | "REOPENED";

export interface TimelineEntry {
  at: string;
  event: HistoryEvent;
  status: CaseStatus;
  /** The department the entry is about. */
  department: { id: string; name: string } | null;
  dueAt: string | null;
  escalationLevel: EscalationLevel | null;
  /** Only for `ESCALATED`. */
  cause: EscalationCause | null;
  publicUpdate: string | null;
  /** Staff only. */
  reason: string | null;
}
