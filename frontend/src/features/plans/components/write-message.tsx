"use client";

import { ArrowUpIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { FormError } from "@/components/forms/form-error";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import { useText } from "@/lib/i18n/text-provider";
import { uuid } from "@/lib/uuid";
import { writeMessage } from "../actions";

export function WriteMessage({ caseId }: { caseId: string }) {
  const { plan } = useText().text.staff;
  const router = useRouter();
  const hintId = useId();
  const { run, pending, error } = useAction();
  const [text, setText] = useState("");
  /** Kept until the message is saved, so a retry never sends it twice. */
  const messageId = useRef<string>(undefined);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        messageId.current ??= uuid();
        const clientMessageId = messageId.current;
        run(async () => {
          await writeMessage(caseId, { clientMessageId, text });
          messageId.current = undefined;
          setText("");
          router.refresh();
        });
      }}
    >
      <div className="flex items-end gap-2">
        <Textarea
          aria-label={plan.write}
          aria-describedby={hintId}
          placeholder={plan.write}
          value={text}
          onChange={(event) => setText(event.target.value)}
          required
          maxLength={1000}
          rows={1}
          className="min-h-11"
        />
        <Button type="submit" size="icon" aria-label={plan.send} disabled={pending || !text.trim()}>
          {pending ? <Spinner /> : <ArrowUpIcon />}
        </Button>
      </div>
      <p id={hintId} className="mt-1.5 text-sm text-muted-foreground">
        {plan.hint}
      </p>
      <FormError error={error} />
    </form>
  );
}
