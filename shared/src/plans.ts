import { z } from "zod";
import { prioritySchema } from "./cases.js";
import type { EscalatedCase, Person } from "./tasks.js";

const reason = z.string().trim().min(5, "Give a short reason").max(500);
/** The order this person looked at. An answer to an older one is refused. */
const round = z.number().int().min(1);

export const changePlanSchema = z.object({
  round,
  /** Every open task of the case, once. */
  tasks: z
    .array(
      z.object({
        id: z.string().min(1),
        priority: prioritySchema,
        /** Open tasks that must finish first. */
        dependsOn: z.array(z.string()).max(20).default([]),
      }),
    )
    .min(1)
    .max(50),
  /** Required from a senior officer, whose order is final. */
  reason: reason.optional(),
});
export type ChangePlanInput = z.input<typeof changePlanSchema>;

export const answerPlanSchema = z.discriminatedUnion("agree", [
  z.object({ round, agree: z.literal(true) }),
  z.object({ round, agree: z.literal(false), reason }),
]);
export type AnswerPlanInput = z.input<typeof answerPlanSchema>;

/** Never put a name or phone number in it. Every department on the case reads it. */
export const caseMessageSchema = z.object({
  clientMessageId: z.uuid(),
  text: z.string().trim().min(1).max(1000),
});
export type CaseMessageInput = z.input<typeof caseMessageSchema>;

/** OPEN waits for answers, DISPUTED for a senior officer. DECIDED was settled by one. */
export type PlanStatus = "OPEN" | "AGREED" | "DISPUTED" | "DECIDED";

export interface CaseMessage {
  id: string;
  author: Person;
  /** Null for a senior officer. */
  department: string | null;
  text: string;
  createdAt: string;
}

/** Where the departments of one case stand on the order of their work. */
export interface CasePlan {
  status: PlanStatus;
  round: number;
  /** Without an answer from everyone by then, a senior officer decides. */
  endsAt: string;
  departments: {
    id: string;
    name: string;
    answer: "AGREED" | "OBJECTED" | null;
    reason: string | null;
  }[];
  decision: { by: string | null; reason: string } | null;
  messages: CaseMessage[];
  canAnswer: boolean;
  /** The supervisor of the lead department can suggest another order. */
  canChange: boolean;
  /** A senior officer can settle it at any time. */
  canDecide: boolean;
  canWrite: boolean;
}

/** A case whose order of work waits for this supervisor. */
export type PlanToAnswer = Pick<
  EscalatedCase,
  | "id"
  | "reference"
  | "excerpt"
  | "taluka"
  | "locality"
  | "priority"
  | "submittedAt"
> & { category: string | null; endsAt: string };
