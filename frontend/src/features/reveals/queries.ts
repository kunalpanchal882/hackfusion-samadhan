import type { CaseRevealState, RevealToVote } from "@hackfusion/shared";
import { read } from "@/lib/api/server";

export const getReveal = (caseId: string) =>
  read<CaseRevealState>(`/grievances/${encodeURIComponent(caseId)}/name-reveal`);

/** Open votes in which this supervisor has not voted yet. */
export const listVotes = () => read<RevealToVote[]>("/name-reveals");
