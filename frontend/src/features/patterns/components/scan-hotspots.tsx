"use client";

import { ActionButton } from "@/components/forms/action-button";
import { useText } from "@/lib/i18n/text-provider";
import { scanHotspots } from "../actions";

export function ScanHotspots() {
  const { text } = useText();
  return (
    <ActionButton
      label={text.staff.patterns.scan}
      variant="outline"
      size="compact"
      action={scanHotspots}
    />
  );
}
