import type { CaseGroup } from '@hackfusion/shared';

/** What lists need to know about the other reports of the same problem. */
export const groupInclude = {
  select: { id: true, _count: { select: { grievances: true } } },
} as const;

/** A group with one report left is no longer a group. */
export function toGroup(
  incident: { id: string; _count: { grievances: number } } | null,
): CaseGroup | null {
  if (!incident || incident._count.grievances < 2) return null;
  return { id: incident.id, reports: incident._count.grievances };
}
