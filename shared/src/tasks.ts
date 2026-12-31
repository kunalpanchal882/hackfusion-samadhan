import { z } from "zod";
import type { UserRole } from "./auth.js";
import { type CaseGroup, type CommunicationChannel, type Priority, prioritySchema } from "./cases.js";

const reason = z.string().trim().min(5, "Give a short reason").max(500);

export const addTasksSchema = z.object({
  tasks: z
    .array(
      z.object({
        /** A temporary name other new tasks can depend on. */
        ref: z.string().min(1).max(40).optional(),
        /** Decides the department and deadline through the active policy. */
        categoryId: z.string().min(1),
        title: z.string().trim().min(3).max(160),
        required: z.boolean().default(true),
        /** Without it, the task gets the usual priority of its category. */
        priority: prioritySchema.optional(),
        /** Existing task IDs or refs that must finish first. */
        dependsOn: z.array(z.string()).max(20).default([]),
      }),
    )
    .min(1)
    .max(10),
});
export type AddTasksInput = z.input<typeof addTasksSchema>;

export const setDependenciesSchema = z.object({ dependsOn: z.array(z.string()).max(20) });
export const taskNoteSchema = z.object({ note: z.string().trim().min(5).max(1000) });
export const requestTransferSchema = z.object({ toDepartmentId: z.string().min(1), reason });
export const reviewTransferSchema = z.object({ approve: z.boolean(), note: reason });
export const decideLoopSchema = z.object({ departmentId: z.string().min(1), reason });
export const listTasksSchema = z.object({
  status: z.enum(["PENDING", "IN_PROGRESS", "COMPLETED", "CANCELLED"]).optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export interface Person {
  id: string;
  name: string | null;
  role: UserRole;
}

export interface TaskTransfer {
  id: string;
  fromDepartmentId: string;
  toDepartmentId: string;
  reason: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "STOPPED_LOOP";
  createdAt: string;
}

export interface DepartmentTask {
  id: string;
  grievanceId: string;
  reference: string | null;
  /** Enough of the case to choose what to work on next. */
  case: {
    /** Null for protected cases. */
    excerpt: string | null;
    taluka: string | null;
    locality: string | null;
    priority: Priority | null;
    source: CommunicationChannel;
    submittedAt: string | null;
    /** Staff only. Other reports of the same problem. */
    group: CaseGroup | null;
  };
  title: string;
  categoryId: string;
  department: { id: string; name: string };
  /** The task that carries the ticket's own category. */
  primary: boolean;
  required: boolean;
  /** Staff only. One case can have a very urgent task and one that can wait. */
  priority: Priority | null;
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  dueAt: string;
  overdue: boolean;
  /** Still in time, but the last day in India. */
  dueToday: boolean;
  canStart: boolean;
  waitingOn: { id: string; title: string }[];
  /** A senior officer must decide before this task can move again. */
  loopStopped: boolean;
  /** Staff only. */
  responsible: Person | null;
  /** Staff only. */
  transfers: TaskTransfer[];
}

export interface CaseTasks {
  tasks: DepartmentTask[];
  /** The ticket cannot be resolved until this is true. */
  allRequiredComplete: boolean;
}

export interface SeniorOfficerOverview {
  stoppedTransfers: DepartmentTask[];
  escalatedCases: EscalatedCase[];
  needsIntervention: EscalatedCase[];
  /** Departments that did not agree on the order of their work. */
  disputedPlans: EscalatedCase[];
  departments: { id: string; name: string; openTasks: number; overdueTasks: number }[];
}

export interface EscalatedCase {
  id: string;
  reference: string | null;
  categoryId: string | null;
  departmentId: string | null;
  /** Null for protected cases. */
  excerpt: string | null;
  taluka: string | null;
  locality: string | null;
  priority: Priority | null;
  overdue: boolean;
  submittedAt: string | null;
  dueAt: string | null;
  escalationDueAt: string | null;
  attentionReason: string | null;
}

export const assignTaskSchema = z.object({ officerId: z.string().min(1) });
