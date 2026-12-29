"use client";

import { ActionButton } from "@/components/forms/action-button";
import { ActionDialog, QUIET_BUTTON } from "@/components/forms/action-dialog";
import { useText } from "@/lib/i18n/text-provider";
import { linkWhatsApp, unlinkWhatsApp } from "../actions";

export function WhatsAppControls({ linked }: { linked: boolean }) {
  const { whatsapp } = useText().text.staff.admin;
  return linked ? (
    <ActionDialog
      label={whatsapp.unlink}
      description={whatsapp.unlinkText}
      button={QUIET_BUTTON}
      onSubmit={() => unlinkWhatsApp()}
    />
  ) : (
    <ActionButton label={whatsapp.link} action={linkWhatsApp} />
  );
}
