"use client";

import { ActionButton } from "@/components/forms/action-button";
import { useText } from "@/lib/i18n/text-provider";
import { resendMessage } from "../actions";

export function ResendMessage({ id }: { id: string }) {
  const { text } = useText();
  return (
    <ActionButton
      label={text.staff.admin.resend}
      variant="outline"
      size="compact"
      action={() => resendMessage(id)}
    />
  );
}
