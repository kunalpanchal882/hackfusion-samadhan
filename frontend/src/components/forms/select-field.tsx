"use client";

import { type ComponentProps, useId } from "react";
import { Field, FieldLabel } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

export interface Option {
  value: string;
  label: string;
}

export function SelectField({
  label,
  options,
  empty,
  ...props
}: Omit<ComponentProps<typeof NativeSelect>, "size" | "id" | "className"> & {
  label: string;
  options: Option[];
  /** Text of a first option without a value. */
  empty?: string;
}) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <NativeSelect id={id} className="w-full" {...props}>
        {empty !== undefined && <NativeSelectOption value="">{empty}</NativeSelectOption>}
        {options.map((option) => (
          <NativeSelectOption key={option.value} value={option.value}>
            {option.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  );
}
