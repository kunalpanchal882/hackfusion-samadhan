"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormError } from "@/components/forms/form-error";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useAction } from "@/hooks/use-action";
import { RequestError } from "@/lib/api/request-error";
import { useText } from "@/lib/i18n/text-provider";
import { staffSignIn } from "../actions";
import { homePath } from "../home-path";

export function StaffSignInForm({ next }: { next: string }) {
  const { text } = useText();
  const router = useRouter();
  const { run, pending, error } = useAction();
  const wrong = error instanceof RequestError && [400, 401].includes(error.status);
  return (
    <form
      className="grid gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        run(async () => {
          const { role } = await staffSignIn({
            email: String(form.get("email")),
            password: String(form.get("password")),
          });
          router.replace(next === "/" ? homePath[role] : (next as "/"));
          router.refresh();
        });
      }}
    >
      <div>
        <h1 className="text-3xl font-medium">{text.staff.signIn.title}</h1>
        <p className="mt-2 text-muted-foreground">{text.staff.signIn.intro}</p>
      </div>
      <Field>
        <FieldLabel htmlFor="email">{text.staff.signIn.email}</FieldLabel>
        <Input id="email" name="email" type="email" autoComplete="username" required />
      </Field>
      <Field data-invalid={wrong}>
        <FieldLabel htmlFor="password">{text.staff.signIn.password}</FieldLabel>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={wrong}
        />
        {wrong && <FieldError>{text.staff.signIn.wrong}</FieldError>}
      </Field>
      {!wrong && <FormError error={error} />}
      <Button type="submit" size="lg" disabled={pending}>
        {pending && <Spinner />}
        {text.signIn.verify}
      </Button>
      <div className="grid justify-items-start text-sm">
        <Link
          href="/staff/forgot-password"
          className="flex min-h-11 items-center font-medium underline underline-offset-4"
        >
          {text.staff.signIn.forgot}
        </Link>
        <Link
          href="/sign-in"
          className="flex min-h-11 items-center font-medium underline underline-offset-4"
        >
          {text.staff.signIn.citizen}
        </Link>
      </div>
    </form>
  );
}
