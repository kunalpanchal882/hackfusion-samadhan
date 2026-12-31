"use client";

import type { CaseDetail, DraftFields, IntakeQuestion } from "@hackfusion/shared";
import { useRef, useState } from "react";
import { FormError } from "@/components/forms/form-error";
import { QuestionFields, readAnswers } from "@/components/forms/question-fields";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useAction } from "@/hooks/use-action";
import { useText } from "@/lib/i18n/text-provider";
import { loadQuestions } from "../actions";
import type { FormLists } from "../queries";
import { CategoryAndPlace } from "./category-and-place";
import { DescriptionField } from "./description-field";

/** Everything is optional here. The summary shows what is still needed before sending. */
export function DraftForm({
  draft,
  lists,
  initialQuestions,
  onSave,
  onCancel,
}: {
  draft: CaseDetail | null;
  lists: FormLists;
  initialQuestions: IntakeQuestion[];
  onSave: (fields: DraftFields) => Promise<void>;
  onCancel: () => void;
}) {
  const { text } = useText();
  const { run, pending, error } = useAction();
  const [questions, setQuestions] = useState(initialQuestions);
  const latest = useRef("");

  /** Each category and taluka has its own questions. */
  function refreshQuestions(categoryId: string, taluka: string) {
    const choice = `${categoryId}/${taluka}`;
    latest.current = choice;
    if (!categoryId || !taluka) return setQuestions([]);
    run(async () => {
      const loaded = await loadQuestions(categoryId, taluka);
      if (latest.current === choice) setQuestions(loaded);
    });
  }

  return (
    <form
      className="flex min-h-0 flex-1 flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        run(() => onSave(readFields(form, questions)));
      }}
    >
      <div className="grid min-h-0 flex-1 auto-rows-max grid-cols-1 gap-5 overflow-y-auto p-1">
        <DescriptionField value={draft?.description ?? ""} />
        <CategoryAndPlace draft={draft} lists={lists} onChange={refreshQuestions} />
        <Field>
          <FieldLabel htmlFor="people">
            {text.draft.people} ({text.common.optional})
          </FieldLabel>
          <Input
            id="people"
            name="people"
            type="number"
            inputMode="numeric"
            min={1}
            max={10_000_000}
            defaultValue={draft?.affectedPopulation ?? ""}
          />
        </Field>
        {questions.length > 0 && (
          <div className="grid gap-6 border-t pt-6">
            <h3 className="font-semibold">{text.draft.questions}</h3>
            <QuestionFields questions={questions} answers={draft?.answers} />
          </div>
        )}
      </div>
      <FormError error={error} />
      <div className="flex shrink-0 flex-wrap gap-2 rounded-2xl bg-card p-2 shadow-soft [&>button]:px-3">
        <Button type="submit" disabled={pending}>
          {pending && <Spinner />}
          {text.draft.saveReview}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          {text.common.cancel}
        </Button>
      </div>
    </form>
  );
}

function readFields(form: FormData, questions: IntakeQuestion[]): DraftFields {
  const value = (name: string) => String(form.get(name) ?? "").trim();
  return {
    description: value("description"),
    locality: value("locality"),
    ...(value("categoryId") && { categoryId: value("categoryId") }),
    ...(value("taluka") && { taluka: value("taluka") }),
    ...(value("people") && { affectedPopulation: Number(value("people")) }),
    answers: readAnswers(form, questions),
  };
}
