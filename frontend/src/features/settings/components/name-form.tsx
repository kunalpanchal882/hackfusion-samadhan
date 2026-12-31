"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormError } from "@/components/forms/form-error";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAction } from "@/hooks/use-action";
import { useText } from "@/lib/i18n/text-provider";
import { updateProfile } from "../actions";

export function NameForm({ name, citizen = false }: { name: string; citizen?: boolean }) {
  const { text } = useText();
  const router = useRouter();
  const { run, pending, error } = useAction();
  const [saved, setSaved] = useState(false);
  return (
    <form
      className="grid gap-3"
      onChange={() => setSaved(false)}
      onSubmit={(event) => {
        event.preventDefault();
        const next = String(new FormData(event.currentTarget).get("name"));
        run(async () => {
          await updateProfile({ name: next });
          setSaved(true);
          router.refresh();
        });
      }}
    >
      <Field>
        <FieldLabel htmlFor="name">{text.profile.name}</FieldLabel>
        <Input
          id="name"
          name="name"
          required
          maxLength={100}
          autoComplete="name"
          defaultValue={name}
          aria-describedby={citizen ? "name-hint" : undefined}
        />
        {citizen && <FieldDescription id="name-hint">{text.profile.nameHint}</FieldDescription>}
      </Field>
      <FormError error={error} />
      <div className="flex items-center gap-3">
        <Button type="submit" size="compact" disabled={pending}>
          {text.common.save}
        </Button>
        {saved && (
          <p role="status" className="text-sm text-success">
            {text.profile.saved}
          </p>
        )}
      </div>
    </form>
  );
}
