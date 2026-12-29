import type {
  AddTasksInput,
  CaseAttachment,
  CaseDetail,
  CaseTasks,
  DepartmentTask,
  EvidenceReview,
  Priority,
} from "@hackfusion/shared";
import { request } from "@/lib/api/client";

const post = <T>(path: string, body?: unknown) =>
  request<T>(path, { method: "POST", body });

export const startTask = (id: string) => post<DepartmentTask>(`/tasks/${id}/start`);

export const addProgress = (id: string, note: string) =>
  post<DepartmentTask>(`/tasks/${id}/progress`, { note });

export const completeTask = (id: string, note: string) =>
  post<DepartmentTask>(`/tasks/${id}/complete`, { note });

export const assignTask = (id: string, officerId: string) =>
  post<DepartmentTask>(`/tasks/${id}/assign`, { officerId });

export const requestTransfer = (id: string, toDepartmentId: string, reason: string) =>
  post<DepartmentTask>(`/tasks/${id}/transfers`, { toDepartmentId, reason });

export const reviewTransfer = (id: string, approve: boolean, note: string) =>
  post<DepartmentTask>(`/transfers/${id}/review`, { approve, note });

export const decideLoop = (id: string, departmentId: string, reason: string) =>
  post<DepartmentTask>(`/tasks/${id}/decide-loop`, { departmentId, reason });

export const addTasks = (caseId: string, input: AddTasksInput) =>
  post<CaseTasks>(`/grievances/${caseId}/tasks`, input);

export const reviewCase = (
  id: string,
  body: { categoryId?: string; priority?: Priority; note: string },
) => post<CaseDetail>(`/grievances/${id}/review`, body);

export const publishUpdate = (id: string, update: string) =>
  post<CaseDetail>(`/grievances/${id}/updates`, { update });

export const resolveCase = (id: string, description: string) =>
  post<CaseDetail>(`/grievances/${id}/resolutions`, { description });

export const decideEvidence = (id: string, accept: boolean, note: string) =>
  post<EvidenceReview>(`/evidence-reviews/${id}/decide`, { accept, note });

export function uploadRepairPhoto(
  id: string,
  purpose: "BEFORE_RESOLUTION" | "AFTER_RESOLUTION",
  file: File,
) {
  const body = new FormData();
  // The API reads the fields before the file.
  body.set("purpose", purpose);
  body.set("file", file);
  return post<CaseAttachment>(`/grievances/${id}/attachments`, body);
}
