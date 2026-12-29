import type { EvidenceReview } from "@hackfusion/shared";
import {
  CheckIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  CircleHelpIcon,
  type LucideIcon,
  XIcon,
} from "lucide-react";
import { getText } from "@/lib/i18n/server";
import { EvidenceDecision } from "./evidence-decision";

const VERDICT_ICONS = {
  PLAUSIBLE: CircleCheckIcon,
  NEEDS_MORE_EVIDENCE: CircleHelpIcon,
  SUSPICIOUS: CircleAlertIcon,
};

function Points({ Icon, title, items }: { Icon: LucideIcon; title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h4 className="flex items-center gap-2 text-sm font-semibold">
        <Icon className="size-4" aria-hidden="true" />
        {title}
      </h4>
      <ul className="mt-1 grid gap-1 pl-6 text-sm">
        {items.map((item) => (
          <li key={item} className="break-words">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The photo check is advice. A person has the last word when it is not sure. */
export async function EvidenceResult({
  review,
  canDecide,
}: {
  review: EvidenceReview;
  canDecide: boolean;
}) {
  const { text } = await getText();
  const { evidence, ai } = text.staff;
  const Icon = VERDICT_ICONS[review.verdict];
  const open = review.decision === "PENDING" && review.verdict !== "PLAUSIBLE";
  return (
    <div className="grid gap-4 rounded-2xl bg-card shadow-soft p-5">
      <div>
        <h3 className="flex items-center gap-2 font-semibold">
          <Icon className="size-5" aria-hidden="true" />
          {evidence.verdicts[review.verdict]}
        </h3>
        {review.change && <p className="mt-1 break-words">{review.change}</p>}
        <p className="mt-1 text-sm text-muted-foreground">{ai.advice}</p>
      </div>
      <Points Icon={CheckIcon} title={evidence.matched} items={review.matched} />
      <Points Icon={XIcon} title={evidence.suspicious} items={review.suspicious} />
      <Points Icon={CircleHelpIcon} title={evidence.uncertain} items={review.uncertain} />
      {review.decision !== "PENDING" && (
        <p className="rounded-lg bg-muted p-3 text-sm">
          <span className="font-semibold">{evidence.decisions[review.decision]}</span>
          {review.reviewer?.name && ` · ${review.reviewer.name}`}
          {review.reviewNote && <span className="mt-1 block">{review.reviewNote}</span>}
        </p>
      )}
      {open && !canDecide && <p className="text-sm">{evidence.needsPerson}</p>}
      {open && canDecide && <EvidenceDecision reviewId={review.id} />}
    </div>
  );
}
