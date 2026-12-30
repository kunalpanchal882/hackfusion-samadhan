"use client";

import { ActionButton } from "@/components/forms/action-button";
import { ActionDialog, QUIET_BUTTON } from "@/components/forms/action-dialog";
import { NoteField } from "@/components/forms/note-field";
import { useText } from "@/lib/i18n/text-provider";
import { answerPlan } from "../actions";

/** One supervisor answers for the department. */
export function AnswerPlan({ caseId, round }: { caseId: string; round: number }) {
  const { plan, case: words } = useText().text.staff;
  return (
    <>
      <ActionButton
        label={plan.agree}
        size="compact"
        action={() => answerPlan(caseId, { round, agree: true })}
      />
      <ActionDialog
        label={plan.object}
        description={plan.objectText}
        button={QUIET_BUTTON}
        onSubmit={(form) =>
          answerPlan(caseId, { round, agree: false, reason: String(form.get("note")) })
        }
      >
        <NoteField label={words.reason} />
      </ActionDialog>
    </>
  );
}
