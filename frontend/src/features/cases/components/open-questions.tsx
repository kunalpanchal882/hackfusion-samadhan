"use client";

import type { IntakeQuestion } from "@hackfusion/shared";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { FormError } from "@/components/forms/form-error";
import { QuestionFields, readAnswers } from "@/components/forms/question-fields";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useAction } from "@/hooks/use-action";
import { useText } from "@/lib/i18n/text-provider";
import { sendAnswers } from "../actions";

/** Details asked for after sending, for a very urgent case or after a policy change. */
export function OpenQuestions({
  id,
  questions,
}: {
  id: string;
  questions: IntakeQuestion[];
}) {
  const { text } = useText();
  const router = useRouter();
  const [empty, setEmpty] = useState(false);
  const { run, pending, error } = useAction();
  return (
    <section className="grid gap-5 rounded-2xl bg-card p-5 shadow-soft md:p-6">
      <div>
        <h2 className="text-xl font-medium">{text.cases.questionsTitle}</h2>
        <p className="mt-1 text-muted-foreground">{text.cases.questionsText}</p>
      </div>
      <form
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          const answers = readAnswers(new FormData(event.currentTarget), questions);
          const missing = Object.keys(answers).length === 0;
          setEmpty(missing);
          if (missing) return;
          run(async () => {
            await sendAnswers(id, answers);
            router.refresh();
          });
        }}
      >
        <QuestionFields questions={questions} />
        {empty && <p role="alert" className="text-sm text-destructive">{text.cases.answerOne}</p>}
        <FormError error={error} />
        <Button type="submit" disabled={pending} className="justify-self-start">
          {pending && <Spinner />}
          {text.cases.sendAnswers}
        </Button>
      </form>
    </section>
  );
}
