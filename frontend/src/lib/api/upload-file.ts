import type { CaseAttachment } from "@hackfusion/shared";
import { request } from "./client";

export function uploadFile(caseId: string, purpose: CaseAttachment["purpose"], file: File) {
  const body = new FormData();
  // The API reads the fields before the file.
  body.set("purpose", purpose);
  body.set("file", file);
  return request<CaseAttachment>(`/grievances/${caseId}/attachments`, { method: "POST", body });
}
