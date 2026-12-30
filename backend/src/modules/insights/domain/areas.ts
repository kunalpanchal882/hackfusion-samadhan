import type { MapArea } from '@hackfusion/shared';
import { isSamePlace } from '../../../common/place.js';
import { TALUKA_CENTERS } from '../../../constants/talukas.js';
import { villagePosition } from './village-position.js';

export interface AreaCase {
  id: string;
  incidentId: string | null;
  taluka: string | null;
  locality: string | null;
  category: string | null;
  submittedAt: Date;
  open: boolean;
  overdue: boolean;
}

/** Areas with fewer problems could point to one household. */
export const MIN_PUBLIC_INCIDENTS = 3;

/**
 * Counts reports and distinct problems per area. Several reports of one incident are one problem.
 * The public version has one entry per taluka and leaves out small numbers.
 */
export function summarizeAreas(
  cases: AreaCase[],
  { isPublic }: { isPublic: boolean },
): MapArea[] {
  const groups: AreaCase[][] = [];
  for (const item of cases) {
    const group = groups.find(
      ([first]) =>
        first.taluka === item.taluka &&
        (isPublic || isSamePlace(first.locality ?? '', item.locality ?? '')),
    );
    if (group) group.push(item);
    else groups.push([item]);
  }
  return groups
    .map((group) => toArea(group, isPublic))
    .filter((area) => !isPublic || area.incidents >= MIN_PUBLIC_INCIDENTS)
    .sort((a, b) => b.incidents - a.incidents);
}

function toArea(group: AreaCase[], isPublic: boolean): MapArea {
  const [{ taluka, locality }] = group;
  const village =
    !isPublic && taluka && locality
      ? villagePosition(taluka, locality)
      : undefined;
  const position = village ?? (taluka ? TALUKA_CENTERS[taluka] : undefined);
  const open = group.filter((item) => item.open);
  return {
    taluka,
    locality: isPublic ? null : locality,
    latitude: position?.[0] ?? null,
    longitude: position?.[1] ?? null,
    atVillage: village !== undefined,
    reports: group.length,
    incidents: distinctProblems(group),
    openIncidents: distinctProblems(open),
    overdueIncidents: isPublic
      ? null
      : distinctProblems(open.filter((item) => item.overdue)),
    oldestOpenAt: open.length
      ? new Date(
          Math.min(...open.map((item) => item.submittedAt.getTime())),
        ).toISOString()
      : null,
    topCategories: topThree(group.flatMap((item) => item.category ?? [])),
  };
}

const distinctProblems = (cases: AreaCase[]) =>
  new Set(cases.map((item) => item.incidentId ?? item.id)).size;

function topThree(names: string[]): string[] {
  const counts = new Map<string, number>();
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
  return [...counts]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map(([name]) => name);
}
