"use client";

import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { useText } from "@/lib/i18n/text-provider";

export function DescriptionField({ value }: { value: string }) {
  const { text } = useText();
  return (
    <Field>
      <FieldLabel htmlFor="description">{text.draft.description}</FieldLabel>
      <Textarea
        id="description"
        name="description"
        rows={4}
        maxLength={5000}
        defaultValue={value}
        aria-describedby="description-hint"
      />
      <FieldDescription id="description-hint">
        {text.draft.descriptionHint}
      </FieldDescription>
    </Field>
  );
}
