"use client";

import { EyeIcon, EyeOffIcon, LockKeyholeIcon } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormError } from "@/components/forms/form-error";
import { SignInArt } from "./sign-in-art";
import { ChannelIcon } from "@/components/channel-icon";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useAction } from "@/hooks/use-action";
import { RequestError } from "@/lib/api/request-error";
import { useText } from "@/lib/i18n/text-provider";
import { staffSignIn } from "../actions";
import { homePath } from "../home-path";

const helpLink = "flex min-h-11 items-center font-medium underline underline-offset-4";

export function StaffSignInForm({ next }: { next: string }) {
  const { text } = useText();
  const router = useRouter();
  const { run, pending, error } = useAction();
  const [visible, setVisible] = useState(false);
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
        <SignInArt />
        <h1 className="text-3xl font-medium">{text.staff.signIn.title}</h1>
        <p className="mt-2 text-muted-foreground">{text.staff.signIn.intro}</p>
      </div>
      <Field>
        <FieldLabel htmlFor="email">
          <ChannelIcon channel="EMAIL" className="size-4" />
          {text.staff.signIn.email}
        </FieldLabel>
        <Input id="email" name="email" type="email" autoComplete="username" required />
      </Field>
      <Field data-invalid={wrong}>
        <FieldLabel htmlFor="password">
          <LockKeyholeIcon className="size-4 text-primary" aria-hidden="true" />
          {text.staff.signIn.password}
        </FieldLabel>
        <div className="relative">
          <Input
            className="pe-14"
            id="password"
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            required
            aria-invalid={wrong}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute end-1.5 top-1.5"
            aria-label={visible ? text.common.hidePassword : text.common.showPassword}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOffIcon /> : <EyeIcon />}
          </Button>
        </div>
        {wrong && <FieldError>{text.staff.signIn.wrong}</FieldError>}
      </Field>
      {!wrong && <FormError error={error} />}
      <Button type="submit" size="lg" disabled={pending}>
        {pending && <Spinner />}
        {text.signIn.verify}
      </Button>
      <div className="grid justify-items-start text-sm">
        <Link href="/staff/forgot-password" className={helpLink}>
          {text.staff.signIn.forgot}
        </Link>
        <Link href="/sign-in" className={helpLink}>
          {text.staff.signIn.citizen}
        </Link>
      </div>
    </form>
  );
}
