"use client";

import { EyeIcon } from "lucide-react";
import { useState } from "react";
import { FormError } from "@/components/forms/form-error";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useAction } from "@/hooks/use-action";
import { useText } from "@/lib/i18n/text-provider";
import { showName } from "../actions";

/** The name stays out of the page until the senior officer asks, because each look is recorded. */
export function ShowName({ caseId }: { caseId: string }) {
  const { reveal } = useText().text.staff;
  const { run, pending, error } = useAction();
  const [name, setName] = useState<string>();
  if (name !== undefined) {
    return (
      <p role="status" className="text-xl font-medium break-words">
        {name}
      </p>
    );
  }
  return (
    <div className="grid gap-2">
      <Button
        className="justify-self-start"
        disabled={pending}
        onClick={() =>
          run(async () => setName((await showName(caseId)).name ?? reveal.noName))
        }
      >
        {pending && <Spinner />}
        {!pending && <EyeIcon aria-hidden="true" />}
        {reveal.show}
      </Button>
      <p className="text-sm text-muted-foreground">{reveal.recorded}</p>
      <FormError error={error} />
    </div>
  );
}
