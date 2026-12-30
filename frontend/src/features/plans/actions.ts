import type { AnswerPlanInput, CaseMessageInput, ChangePlanInput } from "@hackfusion/shared";
import { request } from "@/lib/api/client";

export const answerPlan = (caseId: string, body: AnswerPlanInput) =>
  request<void>(`/grievances/${caseId}/plan/answers`, { method: "POST", body });

export const changePlan = (caseId: string, body: ChangePlanInput) =>
  request<void>(`/grievances/${caseId}/plan`, { method: "PUT", body });

export const writeMessage = (caseId: string, body: CaseMessageInput) =>
  request<void>(`/grievances/${caseId}/plan/messages`, { method: "POST", body });
