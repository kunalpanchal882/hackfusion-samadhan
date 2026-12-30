import { isSamePlace, normalizePlace } from '../../../common/place.js';
import type { Position } from '../../../constants/talukas.js';
import villages from '../../../constants/villages.json' with { type: 'json' };

/**
 * Village centres by taluka and normalised name, from OpenStreetMap (ODbL). A name that two
 * distant villages of one taluka share is left out, so a problem never lands in the wrong one.
 */
const VILLAGES = new Map(
  Object.entries(
    villages as unknown as Record<string, Record<string, Position>>,
  ).map(([taluka, places]) => [taluka, new Map(Object.entries(places))]),
);

/** "Loha Town" is the town of Loha. */
const TOWN = /\s(town|city|शहर)$/u;

/** The centre of a named village or town, or undefined when we do not know where it is. */
export function villagePosition(
  taluka: string,
  locality: string,
): Position | undefined {
  const places = VILLAGES.get(taluka);
  if (!places) return undefined;
  // People also write "Main road, Tamsa". The last part is the widest place, so it goes last.
  for (const part of [locality, ...locality.split(',')]) {
    const name = normalizePlace(part).replace(TOWN, '');
    const position =
      places.get(name) ??
      [...places].find(([village]) => isSamePlace(village, name))?.[1];
    if (position) return position;
  }
  return undefined;
}
