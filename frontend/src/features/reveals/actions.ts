import type { CaseReveal, CaseRevealState, DemoReveal, RevealedName } from "@hackfusion/shared";
import { request } from "@/lib/api/client";

const post = <T>(path: string, body?: unknown) => request<T>(path, { method: "POST", body });

export const askForVote = (caseId: string, reason: string) =>
  post<CaseRevealState>(`/grievances/${caseId}/name-reveal`, { reason });

export const showName = (caseId: string) =>
  post<RevealedName>(`/grievances/${caseId}/name-reveal/show`);

export const castVote = (id: string, approve: boolean, reason: string) =>
  post<void>(`/name-reveals/${id}/votes`, { approve, reason });

export const listDemoVotes = () => request<DemoReveal[]>("/demo/name-reveals");

export const castDemoVotes = (id: string, approvePercent: number) =>
  post<CaseReveal>(`/demo/name-reveals/${id}/votes`, { approvePercent });
