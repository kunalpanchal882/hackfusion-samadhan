"use client";

import { useRouter } from "next/navigation";
import { FormError } from "@/components/forms/form-error";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/use-action";
import { useText } from "@/lib/i18n/text-provider";
import { markAllRead } from "../actions";

export function MarkAllRead() {
  const { text } = useText();
  const router = useRouter();
  const { run, pending, error } = useAction();
  return (
    <div className="mt-4 grid justify-items-start gap-2">
      <Button
        variant="outline"
        disabled={pending}
        onClick={() =>
          run(async () => {
            await markAllRead();
            router.refresh();
          })
        }
      >
        {text.updates.markAll}
      </Button>
      <FormError error={error} />
    </div>
  );
}
