"use client";

import { useState } from "react";
import { ChannelIcon } from "@/components/channel-icon";
import { FormError } from "@/components/forms/form-error";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/use-action";
import { useText } from "@/lib/i18n/text-provider";
import { moveToWhatsApp } from "../actions";

/** Pressing the button is the consent to be written to. */
export function ContinueOnWhatsApp({
  conversationId,
}: {
  conversationId: () => Promise<string>;
}) {
  const { text } = useText();
  const { run, pending, error } = useAction();
  const [sent, setSent] = useState(false);
  return (
    <div className="grid gap-3 px-4 pb-6 md:px-6">
      {sent ? (
        <p role="status" className="rounded-xl bg-info-tint p-4 text-sm">
          {text.draft.whatsappSent}
        </p>
      ) : (
        <Button
          variant="outline"
          className="justify-self-start"
          disabled={pending}
          onClick={() =>
            run(async () => {
              await moveToWhatsApp(await conversationId());
              setSent(true);
            })
          }
        >
          <ChannelIcon channel="WHATSAPP" />
          {text.draft.whatsapp}
        </Button>
      )}
      <FormError error={error} />
    </div>
  );
}
