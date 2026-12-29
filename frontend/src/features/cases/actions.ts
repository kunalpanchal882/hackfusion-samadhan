import type { CaseDetail } from "@hackfusion/shared";
import { request } from "@/lib/api/client";

export const sendAnswers = (id: string, answers: CaseDetail["answers"]) =>
  request<CaseDetail>(`/grievances/${id}/answers`, {
    method: "POST",
    body: { answers },
  });

export const respondToResolution = (
  id: string,
  body: { resolutionId: string; response: "CONFIRM" | "DISPUTE"; feedback?: string },
) =>
  request<CaseDetail>(`/grievances/${id}/resolution-response`, {
    method: "POST",
    body,
  });
