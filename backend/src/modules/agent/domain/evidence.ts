import { z } from 'zod';
import {
  CLOCK_TOLERANCE_MS,
  COPY_DISTANCE,
  SAME_PLACE_METERS,
  UNCHANGED_DISTANCE,
} from '../../../constants/evidence.js';
import type { EvidenceVerdict } from '../../../generated/prisma/client.js';
import { distance } from '../../../integrations/images/fingerprint.js';

const answer = z.enum(['yes', 'no', 'unclear']);
export const comparisonSchema = z.object({
  samePlace: answer,
  problemBefore: answer,
  problemAfter: answer,
  change: z.string(),
});
export type Comparison = z.infer<typeof comparisonSchema>;

export interface Photo {
  sha256: string | null;
  perceptualHash: string | null;
  capturedAt: Date | null;
  latitude: number | null;
  longitude: number | null;
}

export interface Findings {
  verdict: EvidenceVerdict;
  matched: string[];
  suspicious: string[];
  uncertain: string[];
}

/** The closest match between the whole of one picture and any part of the other. */
export function copyDistance(a: Photo, b: Photo): number {
  if (!a.perceptualHash || !b.perceptualHash) return Infinity;
  const [left, right] = [a, b].map((p) => p.perceptualHash!.split(','));
  return Math.min(
    ...right.map((part) => distance(left[0], part)),
    ...left.map((part) => distance(part, right[0])),
  );
}

export const isCopy = (a: Photo, b: Photo): boolean =>
  (a.sha256 !== null && a.sha256 === b.sha256) ||
  copyDistance(a, b) <= COPY_DISTANCE;

/**
 * Weighs everything known about a repair photo. Any doubt goes to a person. Missing data is a
 * reason to ask for more, never a sign of cheating.
 */
export function weighEvidence(input: {
  before: Photo;
  after: Photo;
  /** Another photo, from this or another case, that the after photo copies. */
  reused: 'this-case' | 'another-case' | null;
  /** The after photo must be newer than this: the submission or the last dispute. */
  workStartedAt: Date;
  now: Date;
  comparison: Comparison | null;
}): Findings {
  const { before, after, reused, comparison } = input;
  const matched: string[] = [];
  const suspicious: string[] = [];
  const uncertain: string[] = [];

  if (reused === 'another-case') {
    suspicious.push('The after photo matches a photo from another case.');
  }
  if (reused === 'this-case') {
    suspicious.push('The after photo was already used earlier in this case.');
  }
  const unchanged =
    (after.sha256 !== null && after.sha256 === before.sha256) ||
    wholeDistance(before, after) <= UNCHANGED_DISTANCE;
  if (unchanged) suspicious.push('Before and after are the same picture.');
  if (!after.perceptualHash) {
    uncertain.push('The after photo is too plain or unreadable to compare.');
  }

  const taken = after.capturedAt?.getTime();
  if (taken === undefined) {
    uncertain.push('The after photo does not say when it was taken.');
  } else if (taken < input.workStartedAt.getTime() - CLOCK_TOLERANCE_MS) {
    suspicious.push('The after photo was taken before this work could start.');
  } else if (taken > input.now.getTime() + CLOCK_TOLERANCE_MS) {
    suspicious.push('The after photo has a date in the future.');
  } else {
    matched.push('The after photo was taken after the work could start.');
  }

  const apart = metersApart(before, after);
  if (apart === null) {
    uncertain.push('At least one photo has no location.');
  } else if (apart > SAME_PLACE_METERS) {
    suspicious.push(
      `The photos were taken ${apart >= 1000 ? `${Math.round(apart / 1000)} km` : `${Math.round(apart)} m`} apart.`,
    );
  } else {
    matched.push('Both photos were taken at the same location.');
  }

  addComparison(comparison, matched, suspicious, uncertain);
  const convincing =
    taken !== undefined &&
    comparison?.samePlace === 'yes' &&
    comparison.problemBefore === 'yes' &&
    comparison.problemAfter === 'no';
  return {
    matched,
    suspicious,
    uncertain,
    verdict:
      suspicious.length > 0
        ? 'SUSPICIOUS'
        : convincing
          ? 'PLAUSIBLE'
          : 'NEEDS_MORE_EVIDENCE',
  };
}

function addComparison(
  comparison: Comparison | null,
  matched: string[],
  suspicious: string[],
  uncertain: string[],
) {
  if (!comparison) {
    uncertain.push('The pictures were not compared automatically.');
    return;
  }
  const { samePlace, problemBefore, problemAfter } = comparison;
  if (samePlace === 'yes') matched.push('Both photos seem to show one place.');
  if (samePlace === 'no') {
    suspicious.push('The photos seem to show different places.');
  }
  if (samePlace === 'unclear') {
    uncertain.push('It is not clear that both photos show one place.');
  }
  if (problemBefore !== 'yes') {
    uncertain.push('The before photo does not clearly show the problem.');
  }
  if (problemAfter === 'no') {
    matched.push('The problem is no longer visible in the after photo.');
  }
  if (problemAfter === 'yes') {
    suspicious.push('The after photo still seems to show the problem.');
  }
  if (problemAfter === 'unclear') {
    uncertain.push('It is not clear that the problem is gone.');
  }
}

function wholeDistance(a: Photo, b: Photo): number {
  if (!a.perceptualHash || !b.perceptualHash) return Infinity;
  return distance(a.perceptualHash.slice(0, 16), b.perceptualHash.slice(0, 16));
}

function metersApart(a: Photo, b: Photo): number | null {
  if (
    a.latitude === null ||
    a.longitude === null ||
    b.latitude === null ||
    b.longitude === null
  ) {
    return null;
  }
  const rad = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * rad;
  const dLon = (b.longitude - a.longitude) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.latitude * rad) *
      Math.cos(b.latitude * rad) *
      Math.sin(dLon / 2) ** 2;
  return 12_742_000 * Math.asin(Math.sqrt(h));
}
