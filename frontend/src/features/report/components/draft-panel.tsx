"use client";

import type { CaseDetail, DraftFields, IntakeQuestion } from "@hackfusion/shared";
import { FileTextIcon } from "lucide-react";
import { useState } from "react";
import { FormError } from "@/components/forms/form-error";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/use-action";
import { useText } from "@/lib/i18n/text-provider";
import { loadQuestions } from "../actions";
import type { FormLists } from "../queries";
import { DraftFiles } from "./draft-files";
import { DraftForm } from "./draft-form";
import { DraftSummary } from "./draft-summary";
import { SendDraft } from "./send-draft";
import { UrgentSent } from "./urgent-sent";

export function DraftPanel({
  draft,
  lists,
  manual,
  signedIn,
  onChange,
  onSave,
  onDiscarded,
}: {
  draft: CaseDetail | null;
  lists: FormLists;
  manual: boolean;
  signedIn: boolean;
  onChange: (draft: CaseDetail) => void;
  onSave: (fields: DraftFields) => Promise<CaseDetail>;
  onDiscarded: () => void;
}) {
  const { text } = useText();
  const { run, pending, error } = useAction();
  // Null while the form is closed.
  const [questions, setQuestions] = useState<IntakeQuestion[] | null>(manual && !draft ? [] : null);

  const openForm = () =>
    run(async () => {
      const known = draft?.category && draft.taluka;
      setQuestions(known ? await loadQuestions(draft.category!.id, draft.taluka!) : []);
    });

  const send = draft && (
    <SendDraft draft={draft} signedIn={signedIn} onSent={onChange} onDiscarded={onDiscarded} />
  );

  return (
    <section
      className={questions ? "flex h-full min-h-0 flex-col gap-3 p-3" : "grid gap-6 p-4 md:p-6"}
      aria-labelledby="draft-title"
    >
      <header className="grid gap-1">
        <h2 id="draft-title" className="flex items-center gap-2 text-xl font-semibold">
          <FileTextIcon aria-hidden="true" className="size-5 shrink-0 text-primary" />
          {draft && !draft.reference && !questions ? text.draft.reviewDraft : text.draft.title}
        </h2>
        {questions && <p className="text-sm text-muted-foreground">{text.draft.unsentHint}</p>}
        {draft && !questions && !draft.reference && (
          <p role="status" className="text-sm font-medium text-link">
            {!draft.readyToSubmit ? text.draft.stillNeeded : signedIn ? text.draft.readyHint : text.status.DRAFT}
          </p>
        )}
      </header>
      {questions ? (
        <DraftForm
          draft={draft}
          lists={lists}
          initialQuestions={questions}
          onCancel={() => setQuestions(null)}
          onSave={async (fields) => {
            onChange(await onSave(fields));
            setQuestions(null);
          }}
        />
      ) : draft?.reference ? (
        <UrgentSent item={draft} />
      ) : draft ? (
        <>
          <DraftSummary draft={draft} onEdit={openForm} pending={pending} />
          {/* In danger nobody should scroll past the photos to send it. */}
          {draft.veryUrgent && send}
          <DraftFiles draft={draft} onChange={onChange} />
          {!draft.veryUrgent && send}
        </>
      ) : (
        <div className="grid justify-items-start gap-4 rounded-2xl bg-card p-5 shadow-soft">
          <p className="text-muted-foreground">{text.draft.empty}</p>
          <Button variant="outline" onClick={openForm} disabled={pending}>
            {text.draft.fill}
          </Button>
        </div>
      )}
      <FormError error={error} />
    </section>
  );
}
