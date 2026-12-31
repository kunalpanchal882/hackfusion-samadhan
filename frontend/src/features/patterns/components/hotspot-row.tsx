import { MoreDetails } from "@/components/more-details";
import { TableCell, TableRow } from "@/components/ui/table";
import type { Hotspot } from "@hackfusion/shared";
import { formatDate } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { HotspotDecision } from "./hotspot-decision";

/** One place that keeps breaking: its history, a careful guess at the cause, and what to check. */
export async function HotspotRow({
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
  ];
  return (
    <TableRow>
      <TableCell>
        <h3 className="font-semibold">
          {hotspot.locality}, {policyText(hotspot.taluka, language)}
        </h3>
        <p className="text-sm text-muted-foreground">
          {groups[hotspot.problemGroup] ?? hotspot.problemGroup}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">{patterns.statuses[hotspot.status]}</p>
      </TableCell>
      <TableCell>
        <p>{hotspot.proposedInspection}</p>
        <MoreDetails label={text.staff.admin.details}>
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
        </MoreDetails>
        {canDecide && hotspot.status === "PROPOSED" && <HotspotDecision id={hotspot.id} />}
      </TableCell>
    </TableRow>
  );
}
