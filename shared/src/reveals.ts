import { z } from "zod";

const reason = z.string().trim().min(5, "Give a short reason").max(500);

/** Never put a name or phone number in the reason. Voters read it. */
export const requestRevealSchema = z.object({ reason });
export const castRevealVoteSchema = z.object({ approve: z.boolean(), reason });

export type RevealStatus = "OPEN" | "APPROVED" | "REJECTED";

/** A vote on showing the hidden name of one case to senior officers. */
export interface CaseReveal {
  id: string;
  status: RevealStatus;
  reason: string;
  approvals: number;
  rejections: number;
  endsAt: string;
}

export interface CaseRevealState {
  /** The newest vote, if there was one. */
  latest: CaseReveal | null;
  canRequest: boolean;
  /** Only a senior officer, after an approved vote. */
  canSeeName: boolean;
}

/** All that a voter learns about the case. */
export interface RevealToVote {
  id: string;
  reference: string | null;
  category: string | null;
  taluka: string | null;
  reason: string;
  endsAt: string;
}

export interface RevealedName {
  /** Null when the citizen never gave a name. */
  name: string | null;
}

/** Demo only: how many of the supervisors who have not voted say yes. The rest say no. */
export const demoVotesSchema = z.object({ approvePercent: z.int().min(0).max(100) });

export interface DemoReveal extends RevealToVote {
  /** Supervisors who may vote and have not. */
  waiting: number;
}
