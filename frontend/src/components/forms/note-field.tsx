"use client";

import { useId } from "react";
import { Field, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

/** A required explanation. The API asks for a few words with every decision. */
export function NoteField({
  label,
  name = "note",
  minLength = 5,
  maxLength = 500,
}: {
  label: string;
  name?: string;
  minLength?: number;
  maxLength?: number;
}) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Textarea id={id} name={name} required minLength={minLength} maxLength={maxLength} />
    </Field>
  );
}
