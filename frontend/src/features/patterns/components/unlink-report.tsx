"use client";

import { ActionButton } from "@/components/forms/action-button";
import { QUIET_BUTTON } from "@/components/forms/action-dialog";
import { useText } from "@/lib/i18n/text-provider";
import { unlinkReport } from "../actions";

export function UnlinkReport({ incidentId, caseId }: { incidentId: string; caseId: string }) {
  const { text } = useText();
  return (
    <ActionButton
      label={text.staff.patterns.unlink}
      {...QUIET_BUTTON}
      action={() => unlinkReport(incidentId, caseId)}
    />
  );
}
