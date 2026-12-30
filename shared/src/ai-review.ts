import type { Priority } from "./cases.js";

/** Suggestions for staff. Nothing here is a decision until a person acts on it. */
export interface AiReview {
  status: "QUEUED" | "RUNNING" | "SUCCEEDED" | "FAILED" | "SKIPPED";
  summary: string | null;
  sentiment: string | null;
  /** How sure the model is of the category, from 0 to 1. */
  confidence: number | null;
  model: string | null;
  suggestedCategoryId: string | null;
  /** The complaint text tried to instruct the system. Nothing was done. */
  instructionsIgnored: boolean;
  /** Send the ones you accept to `POST /grievances/:id/tasks`. */
  suggestedTasks: {
    categoryId: string;
    title: string;
    waitsForMain: boolean;
    /** Null in reviews from before tasks had their own priority. */
    priority: Priority | null;
    reason: string | null;
  }[];
  policyReason: string | null;
  automaticAnswer: boolean;
  breachProbability: number | null;
  predictedResolutionAt: string | null;
  similarCases: {
    id: string;
    rank: number;
    similarity: number;
    rationale: string;
    complaint: string;
    resolution: string | null;
    status: string;
  }[];
}
