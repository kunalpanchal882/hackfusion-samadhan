"use client";

import { CheckIcon, MessageCircleWarningIcon } from "lucide-react";
import { ActionDialog, QUIET_BUTTON } from "@/components/forms/action-dialog";
import { NoteField } from "@/components/forms/note-field";
import { useText } from "@/lib/i18n/text-provider";
import { answerPlan } from "../actions";

/** One supervisor answers for the department. */
export function AnswerPlan({ caseId, round }: { caseId: string; round: number }) {
  const { plan, case: words } = useText().text.staff;
  return (
    <>
      <ActionDialog
        label={plan.approveOrder}
        icon={<CheckIcon aria-hidden="true" />}
        description={plan.approveText}
        button={{ size: "compact" }}
        onSubmit={() => answerPlan(caseId, { round, agree: true })}
      />
      <ActionDialog
        label={plan.objectOrder}
        icon={<MessageCircleWarningIcon aria-hidden="true" />}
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
