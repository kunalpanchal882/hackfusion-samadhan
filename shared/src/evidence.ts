import { z } from "zod";
import type { Person } from "./tasks.js";

export const decideEvidenceSchema = z.object({
  accept: z.boolean(),
  note: z.string().trim().min(5).max(500),
});

/** The verdict is advice. A resolution needs a plausible verdict or a person's acceptance. */
export interface EvidenceReview {
  id: string;
  beforeId: string | null;
  afterId: string | null;
  verdict: "PLAUSIBLE" | "NEEDS_MORE_EVIDENCE" | "SUSPICIOUS";
  matched: string[];
  suspicious: string[];
  uncertain: string[];
  /** What appears to have changed, in one sentence. */
  change: string | null;
  decision: "PENDING" | "ACCEPTED" | "REJECTED";
  reviewer: Person | null;
  reviewNote: string | null;
  createdAt: string;
}
