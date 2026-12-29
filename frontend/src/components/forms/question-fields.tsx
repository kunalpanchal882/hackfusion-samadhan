"use client";

import type { CaseDetail, IntakeQuestion } from "@hackfusion/shared";
import { useId } from "react";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { policyText } from "@/lib/i18n/policy-text";
import { useText } from "@/lib/i18n/text-provider";

type Answers = CaseDetail["answers"];
const PREFIX = "answer.";

/** The department's questions, with inputs that fit each type. */
export function QuestionFields({
  questions,
  answers = {},
}: {
  questions: IntakeQuestion[];
  answers?: Answers;
}) {
  const { language } = useText();
  return questions.map((question) => (
    <QuestionField
      key={question.fieldId}
      question={question}
      label={policyText(question.prompt, language)}
      answer={answers[question.fieldId]}
    />
  ));
}

/** Reads the answers back out of the form. Blank ones are left out. */
export function readAnswers(form: FormData, questions: IntakeQuestion[]) {
  const answers: Answers = {};
  for (const { fieldId, type } of questions) {
    const value = form.get(PREFIX + fieldId);
    if (typeof value !== "string" || !value.trim()) continue;
    if (type === "BOOLEAN") answers[fieldId] = value === "true";
    else if (type === "INTEGER") answers[fieldId] = Number(value);
    else answers[fieldId] = value.trim();
  }
  return answers;
}

function QuestionField({
  question,
  label,
  answer,
}: {
  question: IntakeQuestion;
  label: string;
  answer: Answers[string] | undefined;
}) {
  const id = useId();
  const name = PREFIX + question.fieldId;
  if (question.type === "BOOLEAN" || question.type === "ENUM") {
    return (
      <ChoiceField name={name} label={label} question={question} answer={answer} />
    );
  }
  const isNumber = question.type === "INTEGER";
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        name={name}
        defaultValue={answer === undefined ? "" : String(answer)}
        {...(isNumber
          ? {
              type: "number",
              inputMode: "numeric" as const,
              step: 1,
              min: question.min ?? undefined,
              max: question.max ?? undefined,
            }
          : { type: "text", maxLength: 500 })}
      />
    </Field>
  );
}

function ChoiceField({
  name,
  label,
  question,
  answer,
}: {
  name: string;
  label: string;
  question: IntakeQuestion;
  answer: Answers[string] | undefined;
}) {
  const { text, language } = useText();
  const options =
    question.type === "BOOLEAN"
      ? [
          { value: "true", label: text.common.yes },
          { value: "false", label: text.common.no },
        ]
      : question.options.map((value) => ({
          value,
          label: policyText(value, language),
        }));
  return (
    <fieldset>
      <legend className="mb-2 text-sm leading-snug font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 cursor-pointer items-center rounded-full border border-input bg-card px-5 text-sm transition-colors duration-200 hover:bg-muted has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring"
          >
            <input
              type="radio"
              className="sr-only"
              name={name}
              value={option.value}
              defaultChecked={String(answer) === option.value}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
