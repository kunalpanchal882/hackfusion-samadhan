import type { CaseRevealState, RevealedName } from "@hackfusion/shared";
import { request } from "@/lib/api/client";

const post = <T>(path: string, body?: unknown) => request<T>(path, { method: "POST", body });

export const askForVote = (caseId: string, reason: string) =>
  post<CaseRevealState>(`/grievances/${caseId}/name-reveal`, { reason });

export const showName = (caseId: string) =>
  post<RevealedName>(`/grievances/${caseId}/name-reveal/show`);

export const castVote = (id: string, approve: boolean, reason: string) =>
  post<void>(`/name-reveals/${id}/votes`, { approve, reason });
