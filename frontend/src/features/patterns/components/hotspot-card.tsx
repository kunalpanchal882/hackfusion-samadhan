import type { Hotspot } from "@hackfusion/shared";
import { formatDate } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { HotspotDecision } from "./hotspot-decision";

/** One place that keeps breaking: its history, a careful guess at the cause, and what to check. */
export async function HotspotCard({
  hotspot,
  canDecide,
}: {
  hotspot: Hotspot;
  canDecide: boolean;
}) {
  const { text, language } = await getText();
  const { patterns, ai } = text.staff;
  const groups: Record<string, string> = patterns.groups;
  const facts = [
    [patterns.cause, hotspot.possibleCause],
    [patterns.uncertainty, hotspot.uncertainty],
    [patterns.inspection, hotspot.proposedInspection],
  ];
  return (
    <article className="grid gap-4 rounded-2xl bg-card shadow-soft p-5">
      <div>
        <h3 className="text-lg font-semibold">
          {hotspot.locality}, {policyText(hotspot.taluka, language)}
        </h3>
        <p className="text-sm text-muted-foreground">
          {groups[hotspot.problemGroup] ?? hotspot.problemGroup}
        </p>
      </div>
      <ol className="flex flex-wrap gap-2 text-sm">
        {hotspot.cases.map(({ reference, occurredOn }) => (
          <li key={reference} className="rounded-lg bg-muted px-3 py-2">
            <span className="block font-medium">{formatDate(occurredOn, language)}</span>
            <span className="text-muted-foreground">{reference}</span>
          </li>
        ))}
      </ol>
      <dl className="grid gap-3">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm font-semibold">{label}</dt>
            <dd className="mt-0.5 break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-muted-foreground">{ai.advice}</p>
      {hotspot.reviewNote && (
        <p className="rounded-lg bg-muted p-3 text-sm">
          {hotspot.reviewer?.name && <strong>{hotspot.reviewer.name}: </strong>}
          {hotspot.reviewNote}
        </p>
      )}
      {canDecide && hotspot.status === "PROPOSED" && <HotspotDecision id={hotspot.id} />}
    </article>
  );
}
