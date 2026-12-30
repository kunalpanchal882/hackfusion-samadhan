"use client";

import { type CaseDetail, phoneSchema } from "@hackfusion/shared";
import { useState } from "react";
import { FormError } from "@/components/forms/form-error";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useAction } from "@/hooks/use-action";
import { useText } from "@/lib/i18n/text-provider";
import { submitUrgent } from "../actions";

/** For someone in danger who is not signed in: only a number to call back, and no code. */
export function SendUrgent({
  draft,
  onSent,
}: {
  draft: CaseDetail;
  onSent: (sent: CaseDetail) => void;
}) {
  const { text } = useText();
  const { run, pending, error } = useAction();
  const [invalid, setInvalid] = useState(false);

  function send(form: FormData) {
    const phone = phoneSchema.safeParse(String(form.get("phone")));
    setInvalid(!phone.success);
    if (!phone.success) return;
    run(async () => onSent(await submitUrgent(draft.id, draft.draftVersion, phone.data)));
  }

  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        send(new FormData(event.currentTarget));
      }}
    >
      <p className="font-medium">{text.urgent.call}</p>
      <Field data-invalid={invalid}>
        <FieldLabel htmlFor="urgent-phone">{text.signIn.phone}</FieldLabel>
        <Input
          id="urgent-phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          aria-invalid={invalid}
          aria-describedby="urgent-phone-hint"
        />
        <FieldDescription id="urgent-phone-hint">{text.urgent.phoneHint}</FieldDescription>
        {invalid && <FieldError>{text.signIn.phoneInvalid}</FieldError>}
      </Field>
      <FormError error={error} />
      <Button type="submit" size="lg" disabled={!draft.readyToSubmit || pending}>
        {pending && <Spinner />}
        {text.urgent.send}
      </Button>
    </form>
  );
}
