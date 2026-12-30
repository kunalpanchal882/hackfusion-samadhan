import { normalizePlace } from '../../../common/place.js';
import {
  AT_RISK_PROBABILITY,
  DUPLICATE_WEIGHTS,
  DUPLICATE_WINDOW_DAYS,
  MIN_DUPLICATE_MEANING,
  MIN_DUPLICATE_SCORE,
  MIN_FORECAST_CASES,
} from '../../../constants/triage.js';

const DAY_MS = 86_400_000;

interface Report {
  locality: string | null;
  submittedAt: Date;
}

export interface DuplicateScore {
  meaning: number;
  place: number;
  minutesApart: number;
  combined: number;
}

/** 1 is the same place, 0 another one, and 0.5 means that nobody can tell from the names. */
function comparePlaces(a: string | null, b: string | null): number {
  if (!a || !b) return 0.5;
  const [x, y] = [normalizePlace(a), normalizePlace(b)];
  if (x === y) return 1;
  // "Shivaji Nagar" and "शिवाजी नगर" can be one place, and so can "Shivaji Nagar, bus stand".
  const latin = /\p{Script=Latin}/u;
  if (latin.test(x) !== latin.test(y)) return 0.5;
  return ` ${x} `.includes(` ${y} `) || ` ${y} `.includes(` ${x} `) ? 0.5 : 0;
}

/** Null when the two reports are not close enough to show to an officer. */
export function scoreDuplicate(
  a: Report,
  b: Report,
  meaning: number,
  minMeaning = MIN_DUPLICATE_MEANING,
): DuplicateScore | null {
  const minutesApart = Math.round(
    Math.abs(a.submittedAt.getTime() - b.submittedAt.getTime()) / 60_000,
  );
  const place = comparePlaces(a.locality, b.locality);
  // The same words in two places that are known to differ are two problems.
  if (place === 0) return null;
  const time = Math.max(0, 1 - minutesApart / (DUPLICATE_WINDOW_DAYS * 1440));
  const combined =
    meaning * DUPLICATE_WEIGHTS.meaning +
    place * DUPLICATE_WEIGHTS.place +
    time * DUPLICATE_WEIGHTS.time;
  return meaning >= minMeaning && combined >= MIN_DUPLICATE_SCORE
    ? { meaning, place, minutesApart, combined }
    : null;
}

export interface Forecast {
  breachProbability: number;
  predictedResolutionAt: Date;
  sampleSize: number;
  atRisk: boolean;
}

/** From how long similar settled cases took. Null when there are too few to say anything. */
export function forecast(
  submittedAt: Date,
  slaDays: number,
  pastDays: number[],
): Forecast | null {
  if (pastDays.length < MIN_FORECAST_CASES) return null;
  const sorted = [...pastDays].sort((x, y) => x - y);
  const median = sorted[Math.floor(sorted.length / 2)];
  const breachProbability =
    pastDays.filter((days) => days > slaDays).length / pastDays.length;
  return {
    breachProbability,
    predictedResolutionAt: new Date(submittedAt.getTime() + median * DAY_MS),
    sampleSize: pastDays.length,
    atRisk: breachProbability >= AT_RISK_PROBABILITY,
  };
}
