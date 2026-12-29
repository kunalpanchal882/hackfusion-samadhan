import type { MapArea } from "@hackfusion/shared";

/** A frame around Nanded district, in degrees. */
const BOUNDS = { west: 76.9, east: 78.45, south: 18.35, north: 20 };
/** One degree of longitude is this much shorter than one of latitude there. */
const SQUEEZE = Math.cos((19.2 * Math.PI) / 180);
const SCALE = 300;
const MIN_RADIUS = 7;
const MAX_RADIUS = 40;

export const MAP_WIDTH = (BOUNDS.east - BOUNDS.west) * SQUEEZE * SCALE;
export const MAP_HEIGHT = (BOUNDS.north - BOUNDS.south) * SCALE;

export interface Bubble {
  taluka: string;
  x: number;
  y: number;
  radius: number;
  /** Radius of the overdue part, so that areas compare fairly. */
  overdueRadius: number;
  problems: number;
  open: number;
  overdue: number;
}

/** One circle per taluka. Its area, not its radius, follows the number of problems. */
export function toBubbles(areas: MapArea[]): Bubble[] {
  const placed = areas.flatMap((area) =>
    area.taluka && area.latitude !== null && area.longitude !== null
      ? [{ ...area, taluka: area.taluka, lat: area.latitude, lon: area.longitude }]
      : [],
  );
  const talukas = Object.entries(Object.groupBy(placed, ({ taluka }) => taluka)).map(
    ([taluka, parts = []]) => ({
      taluka,
      x: (parts[0].lon - BOUNDS.west) * SQUEEZE * SCALE,
      y: (BOUNDS.north - parts[0].lat) * SCALE,
      problems: sum(parts.map(({ incidents }) => incidents)),
      open: sum(parts.map(({ openIncidents }) => openIncidents)),
      overdue: sum(parts.map(({ overdueIncidents }) => overdueIncidents ?? 0)),
    }),
  );
  const most = Math.max(1, ...talukas.map(({ problems }) => problems));
  return talukas
    .map((item) => {
      const radius = Math.max(MIN_RADIUS, MAX_RADIUS * Math.sqrt(item.problems / most));
      const share = item.problems ? item.overdue / item.problems : 0;
      return { ...item, radius, overdueRadius: radius * Math.sqrt(share) };
    })
    .toSorted((a, b) => b.radius - a.radius);
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
