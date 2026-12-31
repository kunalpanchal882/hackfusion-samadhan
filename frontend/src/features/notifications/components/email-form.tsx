"use client";

import { useState } from "react";
import { FormError } from "@/components/forms/form-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAction } from "@/hooks/use-action";
import { fill } from "@/lib/i18n/language";
import { useText } from "@/lib/i18n/text-provider";
import { requestEmail } from "../actions";

export function EmailForm() {
  const { text } = useText();
  const { run, pending, error } = useAction();
  const [sentTo, setSentTo] = useState<string | null>(null);
  return (
    <form
      className="mt-2 mb-1 grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        const email = String(new FormData(event.currentTarget).get("email"));
        run(async () => {
          await requestEmail(email);
          setSentTo(email);
        });
      }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Input
          className="min-w-0 flex-[1_1_12rem]"
          type="email"
          name="email"
          required
          maxLength={254}
          autoComplete="email"
          aria-label={text.profile.email}
          placeholder={text.profile.email}
        />
        <Button type="submit" variant="outline" disabled={pending}>
          {text.profile.addEmail}
        </Button>
      </div>
      {sentTo && !pending && !error && (
        <p role="status" className="text-sm">
          {fill(text.profile.emailSent, { email: sentTo })}
        </p>
      )}
      <FormError error={error} />
    </form>
  );
}
