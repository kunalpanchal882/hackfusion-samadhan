import type { CasePlan } from "@hackfusion/shared";
import { CheckIcon, ClockIcon, MessageCircleWarningIcon } from "lucide-react";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";

const ICONS = { AGREED: CheckIcon, OBJECTED: MessageCircleWarningIcon, WAITING: ClockIcon };

/** Who agrees, who does not and why, and who has not answered. */
export async function DepartmentAnswers({
  departments,
}: {
  departments: CasePlan["departments"];
}) {
  const { text, language } = await getText();
  const { answers } = text.staff.plan;
  return (
    <ul className="grid gap-2 text-sm">
      {departments.map(({ id, name, answer, reason }) => {
        const state = answer ?? "WAITING";
        const Icon = ICONS[state];
        return (
          <li key={id} className="flex gap-2.5">
            <Icon
              className={
                state === "AGREED"
                  ? "mt-0.5 size-4 shrink-0 text-success"
                  : "mt-0.5 size-4 shrink-0 text-muted-foreground"
              }
              aria-hidden="true"
            />
            <p className="min-w-0 break-words">
              <span className="font-medium">{policyText(name, language)}</span>{" "}
              <span className="text-muted-foreground">{answers[state]}</span>
              {reason && <span className="mt-0.5 block">{reason}</span>}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
