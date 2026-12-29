import type { CaseDetail, DraftFields, Language } from "@hackfusion/shared";
import { uuid } from "@/lib/uuid";
import { createDraft, startConversation, updateDraft } from "./actions";

/**
 * Starts the conversation and the draft on first use, so opening the page saves nothing. A failed
 * attempt keeps its ID: trying again never makes a second draft.
 */
export function createReportSession(
  savedConversation: string | null,
  language: Language,
) {
  let conversation = savedConversation ? Promise.resolve(savedConversation) : null;
  let submissionId: string | null = null;

  function conversationId(): Promise<string> {
    conversation ??= startConversation(language).then(
      ({ id }) => id,
      (error: unknown) => {
        conversation = null;
        throw error;
      },
    );
    return conversation;
  }

  return {
    conversationId,
    async save(draft: CaseDetail | null, fields: DraftFields): Promise<CaseDetail> {
      if (draft) return updateDraft(draft.id, fields);
      submissionId ??= uuid();
      return createDraft({
        ...fields,
        clientSubmissionId: submissionId,
        conversationId: await conversationId(),
        language,
      });
    },
    /** After a draft was deleted, so the next one is new. */
    reset() {
      submissionId = null;
    },
  };
}

export type ReportSession = ReturnType<typeof createReportSession>;
