"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormError } from "@/components/forms/form-error";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useAction } from "@/hooks/use-action";
import { RequestError } from "@/lib/api/request-error";
import { useText } from "@/lib/i18n/text-provider";
import { setPassword } from "../actions";

/** The link carries its token after `#`, which browsers never send to a server or a log. */
export function ResetPasswordForm() {
  const { text } = useText();
  const router = useRouter();
  const { run, pending, error } = useAction();
  const badLink = error instanceof RequestError && [400, 401, 404].includes(error.status);
  return (
    <form
      className="grid gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        const password = String(new FormData(event.currentTarget).get("password"));
        run(async () => {
          const link = new URLSearchParams(window.location.hash.slice(1));
          await setPassword({ token: link.get("token") ?? "", password });
          router.replace("/staff/sign-in");
        });
      }}
    >
      <h1 className="text-3xl font-medium">{text.staff.signIn.newPassword}</h1>
      <Field>
        <FieldLabel htmlFor="password">{text.staff.signIn.password}</FieldLabel>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={12}
          maxLength={128}
          aria-describedby="password-hint"
        />
        <FieldDescription id="password-hint">
          {text.staff.signIn.passwordHint}
        </FieldDescription>
      </Field>
      {badLink ? (
        <p role="alert" className="text-sm text-destructive">
          {text.staff.signIn.badLink}{" "}
          <Link href="/staff/forgot-password" className="font-medium underline">
            {text.staff.signIn.sendLink}
          </Link>
        </p>
      ) : (
        <FormError error={error} />
      )}
      <Button type="submit" size="lg" disabled={pending}>
        {pending && <Spinner />}
        {text.common.save}
      </Button>
    </form>
  );
}
