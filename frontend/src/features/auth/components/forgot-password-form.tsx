"use client";

import { MailCheckIcon } from "lucide-react";
import { useState } from "react";
import { FormError } from "@/components/forms/form-error";
import { LinkButton } from "@/components/link-button";
import { ChannelIcon } from "@/components/channel-icon";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useAction } from "@/hooks/use-action";
import { useText } from "@/lib/i18n/text-provider";
import { requestPasswordLink } from "../actions";

/** Never says if an address has an account, so nobody can look up who works here. */
export function ForgotPasswordForm() {
  const { text } = useText();
  const { run, pending, error } = useAction();
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <div className="grid justify-items-start gap-4">
        <MailCheckIcon className="size-8" aria-hidden="true" />
        <p role="status" className="text-lg">
          {text.staff.signIn.linkSent}
        </p>
        <LinkButton href="/staff/sign-in" variant="outline">
          {text.staff.signIn.title}
        </LinkButton>
      </div>
    );
  }
  return (
    <form
      className="grid gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        const email = String(new FormData(event.currentTarget).get("email"));
        run(async () => {
          await requestPasswordLink(email);
          setSent(true);
        });
      }}
    >
      <div>
        <h1 className="text-3xl font-medium">{text.staff.signIn.forgot}</h1>
        <p className="mt-2 text-muted-foreground">{text.staff.signIn.forgotText}</p>
      </div>
      <Field>
        <FieldLabel htmlFor="email">
          <ChannelIcon channel="EMAIL" className="size-4" />
          {text.staff.signIn.email}
        </FieldLabel>
        <Input id="email" name="email" type="email" autoComplete="username" required />
      </Field>
      <FormError error={error} />
      <Button type="submit" size="lg" disabled={pending}>
        {pending && <Spinner />}
        {text.staff.signIn.sendLink}
      </Button>
    </form>
  );
}
