"use client";

import { DecideDialogs } from "@/components/forms/decide-dialogs";
import { useText } from "@/lib/i18n/text-provider";
import { reviewTransfer } from "../actions";

export function TransferDecision({ transferId }: { transferId: string }) {
  const { text } = useText();
  return (
    <DecideDialogs
      approve={text.staff.task.approve}
      reject={text.staff.task.reject}
      onDecide={(approved, note) => reviewTransfer(transferId, approved, note)}
    />
  );
}
