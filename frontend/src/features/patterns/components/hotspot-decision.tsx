"use client";

import { DecideDialogs } from "@/components/forms/decide-dialogs";
import { useText } from "@/lib/i18n/text-provider";
import { decideHotspot } from "../actions";

export function HotspotDecision({ id }: { id: string }) {
  const { patterns } = useText().text.staff;
  return (
    <DecideDialogs
      approve={patterns.approve}
      reject={patterns.dismiss}
      onDecide={(approved, note) => decideHotspot(id, approved, note)}
    />
  );
}
