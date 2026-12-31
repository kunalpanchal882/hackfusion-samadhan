"use client";

import { CheckCheckIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormError } from "@/components/forms/form-error";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/use-action";
import { useText } from "@/lib/i18n/text-provider";
import { markAllRead } from "../actions";
import { useUnread } from "../store";

export function MarkAllRead({ pageHasUnread }: { pageHasUnread: boolean }) {
  const { text } = useText();
  const router = useRouter();
  const { run, pending, error } = useAction();
  const unread = useUnread((state) => state.unread);
  if (!pageHasUnread && !unread) return null;
  return (
    <div className="grid gap-2">
      <Button
        variant="outline"
        size="compact"
        disabled={pending}
        onClick={() =>
          run(async () => {
            await markAllRead();
            router.refresh();
          })
        }
      >
        <CheckCheckIcon aria-hidden="true" />
        {text.updates.markAll}
      </Button>
      <FormError error={error} />
    </div>
  );
}
