"use client";

import { useId } from "react";
import { Choice, type ChoiceProps } from "@/components/forms/choice";
import { Field, FieldLabel } from "@/components/ui/field";

/** A dropdown with its label. */
export function SelectField({
  label,
  id,
  ...props
}: Omit<ChoiceProps, "aria-label"> & { label: string }) {
  const ownId = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id ?? ownId}>{label}</FieldLabel>
      <Choice id={id ?? ownId} {...props} />
    </Field>
  );
}
