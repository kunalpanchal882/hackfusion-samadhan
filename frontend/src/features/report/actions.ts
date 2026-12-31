import type {
  CaseDetail,
  Conversation,
  CreateDraftInput,
  CurrentConversation,
  DraftFields,
  Language,
  PolicyDecision,
} from "@hackfusion/shared";
import { request } from "@/lib/api/client";

export const startConversation = (id: string, language: Language) =>
  request<Conversation>("/conversations", { method: "POST", body: { id, language } });

export const loadConversation = (id: string) =>
  request<CurrentConversation>(`/conversations/current?${new URLSearchParams({ id })}`);

export const createDraft = (input: CreateDraftInput) =>
  request<CaseDetail>("/grievances", { method: "POST", body: input });

export const updateDraft = (id: string, fields: DraftFields) =>
  request<CaseDetail>(`/grievances/${id}/draft`, { method: "PATCH", body: fields });

export const cancelDraft = (id: string) =>
  request<CaseDetail>(`/grievances/${id}/cancel`, { method: "POST" });

export const submitDraft = (id: string, draftVersion: number) =>
  request<CaseDetail>(`/grievances/${id}/submit`, {
    method: "POST",
    body: { draftVersion },
  });

/** Danger to people. The number is not checked first. */
export const submitUrgent = (id: string, draftVersion: number, phone: string) =>
  request<CaseDetail>(`/grievances/${id}/submit-urgent`, {
    method: "POST",
    body: { draftVersion, phone },
  });

export const loadCase = (id: string) => request<CaseDetail>(`/grievances/${id}`);

/** Only before the complaint is sent. */
export const removeFile = (id: string) =>
  request<void>(`/attachments/${id}`, { method: "DELETE" });

/** The questions a department asks for this kind of problem in this taluka. */
export async function loadQuestions(categoryId: string, taluka: string) {
  const query = new URLSearchParams({ categoryId, taluka });
  const { questions } = await request<PolicyDecision>(`/policies/evaluate?${query}`);
  return questions;
}

/** Sends a WhatsApp message to the citizen's own number. Answering it continues this conversation. */
export const moveToWhatsApp = (conversationId: string) =>
  request<unknown>(`/conversations/${conversationId}/handoff/whatsapp`, { method: "POST" });
