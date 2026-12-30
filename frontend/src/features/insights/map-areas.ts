import type { MapArea, MapResult } from "@hackfusion/shared";

export interface Counts {
  problems: number;
  open: number;
  overdue: number;
  oldestOpenAt: string | null;
  topCategories: string[];
}

export interface TalukaPoint extends Counts {
  taluka: string;
  latitude: number;
  longitude: number;
}

/** One circle in the close view: a village, or the places of a taluka we cannot locate. */
export interface Spot extends TalukaPoint {
  localities: string[];
  atVillage: boolean;
}

export function countAll(areas: MapArea[]): Counts {
  const oldest = areas.flatMap(({ oldestOpenAt }) => oldestOpenAt ?? []).toSorted();
  return {
    problems: sum(areas.map(({ incidents }) => incidents)),
    open: sum(areas.map(({ openIncidents }) => openIncidents)),
    overdue: sum(areas.map(({ overdueIncidents }) => overdueIncidents ?? 0)),
    oldestOpenAt: oldest[0] ?? null,
    topCategories: mostCommon(areas),
  };
}

/** Areas give their top three without numbers, so a first place in a busy area counts most. */
function mostCommon(areas: MapArea[]): string[] {
  const scores = new Map<string, number>();
  for (const { topCategories, incidents } of areas) {
    topCategories.forEach((name, place) =>
      scores.set(name, (scores.get(name) ?? 0) + incidents / (place + 1)),
    );
  }
  return [...scores]
    .toSorted(([, a], [, b]) => b - a)
    .slice(0, 3)
    .map(([name]) => name);
}

/** Every taluka, also the ones without problems, so the district stays readable. */
export function toTalukas({ areas, places }: MapResult): TalukaPoint[] {
  return places.map((place) => ({
    ...place,
    ...countAll(areas.filter(({ taluka }) => taluka === place.taluka)),
  }));
}

type PlacedArea = MapArea & { taluka: string; latitude: number; longitude: number };

/** Places whose circles would touch at this zoom share one, and part again closer by. */
export function toSpots(areas: MapArea[], zoom: number): Spot[] {
  const groups: PlacedArea[][] = [];
  for (const area of areas.toSorted((a, b) => b.incidents - a.incidents)) {
    if (!isPlaced(area)) continue;
    const near = groups.find(
      ([first]) =>
        first.taluka === area.taluka &&
        first.atVillage === area.atVillage &&
        pixelsBetween(first, area, zoom) < TOUCHING,
    );
    if (near) near.push(area);
    else groups.push([area]);
  }
  return groups.map((group) => {
    const [{ taluka, latitude, longitude, atVillage }] = group;
    const localities = group.flatMap(({ locality }) => locality ?? []);
    return { taluka, latitude, longitude, atVillage, localities, ...countAll(group) };
  });
}

const isPlaced = (area: MapArea): area is PlacedArea =>
  area.taluka !== null && area.latitude !== null && area.longitude !== null;

/** In pixels: a circle with its name. */
const TOUCHING = 60;
/** The whole world at zoom 0, in pixels. */
const WORLD = 512;

function pixelsBetween(a: PlacedArea, b: PlacedArea, zoom: number) {
  const perDegree = (WORLD * 2 ** zoom) / 360;
  const stretch = 1 / Math.cos((a.latitude * Math.PI) / 180);
  return Math.hypot(
    (a.longitude - b.longitude) * perDegree,
    (a.latitude - b.latitude) * stretch * perDegree,
  );
}

/** In rem. The area of a circle, not its width, follows the number of problems. */
export function circleSize(problems: number, most: number) {
  return Math.max(2, 2.75 * Math.sqrt(problems / Math.max(1, most)));
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
