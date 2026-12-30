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
  signedIn,
  onChange,
  onSave,
  onDiscarded,
}: {
  draft: CaseDetail | null;
  lists: FormLists;
  signedIn: boolean;
  onChange: (draft: CaseDetail) => void;
  onSave: (fields: DraftFields) => Promise<CaseDetail>;
  onDiscarded: () => void;
}) {
  const { text } = useText();
  const { run, pending, error } = useAction();
  // Null while the form is closed.
  const [questions, setQuestions] = useState<IntakeQuestion[] | null>(null);

  const openForm = () =>
    run(async () => {
      const known = draft?.category && draft.taluka;
      setQuestions(
        known ? await loadQuestions(draft.category!.id, draft.taluka!) : [],
      );
    });

  const send = draft && (
    <SendDraft draft={draft} signedIn={signedIn} onSent={onChange} onDiscarded={onDiscarded} />
  );

  return (
    <section className="grid gap-6 p-4 md:p-6" aria-labelledby="draft-title">
      <h2 id="draft-title" className="text-xl font-medium">
        {text.draft.title}
      </h2>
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
        <div className="grid justify-items-start gap-4 rounded-2xl bg-muted p-6">
          <FileTextIcon className="size-6" aria-hidden="true" />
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
