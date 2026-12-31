import type { EscalatedCase, SeniorOfficerOverview } from "@hackfusion/shared";

export const dueOf = ({ escalationDueAt, dueAt }: EscalatedCase) => escalationDueAt ?? dueAt;

/** The preview and list must agree. A disputed plan takes precedence over a general escalation. */
export function decisionQueue(overview: SeniorOfficerOverview) {
  const cases = [...overview.escalatedCases, ...overview.needsIntervention, ...overview.disputedPlans];
  return [...new Map(cases.map((item) => [item.id, item])).values()].toSorted((a, b) =>
    (dueOf(a) ?? "9").localeCompare(dueOf(b) ?? "9"),
  );
}
