"use client";

import { ActionButton } from "@/components/forms/action-button";
import { QUIET_BUTTON } from "@/components/forms/action-dialog";
import { useText } from "@/lib/i18n/text-provider";
import { confirmMatch, dismissMatch } from "../actions";

export function MatchDecision(pair: { sourceId: string; candidateId: string }) {
  const { patterns } = useText().text.staff;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ActionButton
        label={patterns.link}
        variant="outline"
        size="compact"
        action={() => confirmMatch(pair)}
      />
      <ActionButton
        label={patterns.separate}
        {...QUIET_BUTTON}
        action={() => dismissMatch(pair)}
      />
    </div>
  );
}
