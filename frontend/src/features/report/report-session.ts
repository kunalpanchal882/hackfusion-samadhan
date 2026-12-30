import type { CaseDetail, DraftFields, Language } from "@hackfusion/shared";
import { uuid } from "@/lib/uuid";
import { createDraft, startConversation, updateDraft } from "./actions";

/**
 * Starts the conversation and the draft on first use, so opening the page saves nothing. A failed
 * attempt keeps its ID: trying again never makes a second draft.
 */
export function createReportSession(
  /** From the address of the page. */
  chat: string,
  saved: boolean,
  language: Language,
) {
  let conversation = saved ? Promise.resolve(chat) : null;
  let submissionId: string | null = null;

  function conversationId(): Promise<string> {
    conversation ??= startConversation(chat, language).then(
      ({ id }) => id,
      (error: unknown) => {
        conversation = null;
        throw error;
      },
    );
    return conversation;
  }

  return {
    chat,
    conversationId,
    /** Null while nothing was saved. Asking does not start it. */
    startedId: () => conversation,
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
  };
}

export type ReportSession = ReturnType<typeof createReportSession>;
