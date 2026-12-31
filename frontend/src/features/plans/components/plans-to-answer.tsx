import { ListOrderedIcon } from "lucide-react";
import { CaseHint } from "@/components/case-hint";
import { CaseRowLink } from "@/components/case-row-link";
import { fill, formatDate } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { listPlans } from "../queries";

/** Shared cases on which this supervisor's department has not answered yet. */
export async function PlansToAnswer({ openCase }: { openCase?: string }) {
  const [{ text, language }, plans] = await Promise.all([getText(), listPlans()]);
  if (plans.length === 0) return null;
  const { plan: words } = text.staff;
  return (
    <section>
      <h2 className="flex items-center gap-2 text-xl font-semibold">
        <ListOrderedIcon aria-hidden="true" className="size-5 text-primary" />
        {words.waiting} <span className="text-muted-foreground">{plans.length}</span>
      </h2>
      <p className="mt-1 text-muted-foreground">{words.waitingText}</p>
      <ul className="mt-2 divide-y overflow-hidden rounded-2xl bg-card shadow-soft">
        {plans.map((item) => (
          <li key={item.id}>
            <CaseRowLink caseId={item.id} list={{ path: "/work", query: {}, openCase }}>
              <span className="font-semibold">
                {item.category ? policyText(item.category, language) : text.cases.untitled}
              </span>
              <CaseHint {...item} />
              <span className="flex flex-wrap justify-between gap-x-3 text-sm">
                <span className="font-medium">
                  {fill(words.answerBy, { time: formatDate(item.endsAt, language, true) })}
                </span>
                <span className="whitespace-nowrap text-muted-foreground">{item.reference}</span>
              </span>
            </CaseRowLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
