"use client";

import { ActionButton } from "@/components/forms/action-button";
import { ActionDialog, QUIET_BUTTON } from "@/components/forms/action-dialog";
import { useText } from "@/lib/i18n/text-provider";
import { setClock } from "../actions";
import { ClockFields, readClock } from "./clock-fields";

export function ClockControls({ simulated }: { simulated: boolean }) {
  const { admin } = useText().text.staff;
  return (
    <>
      <ActionDialog
        label={admin.setClock}
        description={admin.clockText}
        button={{ variant: "outline", size: "compact" }}
        onSubmit={(form) => setClock(readClock(form))}
      >
        <ClockFields />
      </ActionDialog>
      {simulated && (
        <ActionButton label={admin.realTime} {...QUIET_BUTTON} action={() => setClock(null)} />
      )}
    </>
  );
}
