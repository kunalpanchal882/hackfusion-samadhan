"use client";

import { phoneSchema } from "@hackfusion/shared";
import { useState } from "react";
import { FormError } from "@/components/forms/form-error";
import { SignInArt } from "./sign-in-art";
import { ChannelIcon } from "@/components/channel-icon";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useText } from "@/lib/i18n/text-provider";

export function PhoneStep({
  onSend,
  pending,
  error,
}: {
  onSend: (phone: string) => void;
  pending: boolean;
  error: unknown;
}) {
  const { text } = useText();
  const [invalid, setInvalid] = useState(false);

  function submit(form: FormData) {
    const phone = String(form.get("phone"));
    const valid = phoneSchema.safeParse(phone).success;
    setInvalid(!valid);
    if (valid) onSend(phone);
  }

  return (
    <form
      noValidate
      className="grid gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        submit(new FormData(event.currentTarget));
      }}
    >
      <div>
        <SignInArt />
        <h1 className="text-3xl font-medium">{text.signIn.title}</h1>
        <p className="mt-2 text-muted-foreground">{text.signIn.intro}</p>
      </div>
      <Field data-invalid={invalid}>
        <FieldLabel htmlFor="phone">
          <ChannelIcon channel="PHONE_CALL" className="size-4" />
          {text.signIn.phone}
        </FieldLabel>
        <Input
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          aria-invalid={invalid}
          aria-describedby="phone-hint"
        />
        <FieldDescription id="phone-hint">{text.signIn.phoneHint}</FieldDescription>
        {invalid && <FieldError>{text.signIn.phoneInvalid}</FieldError>}
      </Field>
      <FormError error={error} />
      <Button type="submit" size="lg" disabled={pending}>
        {pending && <Spinner />}
        {text.signIn.send}
      </Button>
    </form>
  );
}
