import type { Assessment } from './assessment.js';
import { decide } from './policy-gate.js';
import { forecast, scoreDuplicate } from './similarity.js';

const assessment: Assessment = {
  summary: 'x',
  problem: 'x',
  sentiment: 'CALM',
  severity: 'LOW',
  urgency: 'LOW',
  categoryFits: true,
  betterCategoryId: null,
  confidence: 0.9,
  sensitive: false,
  needsSiteVisit: false,
  embeddedInstructions: false,
  otherWork: [],
};
type Input = Parameters<typeof decide>[0];
const category = { autoResolutionAllowed: true, evidenceMode: null };
const allowed: Input = {
  policy: {
    identityProtected: false,
    reviewRequired: false,
    category,
  } as unknown as Input['policy'],
  threshold: 0.85,
  assessment,
  possibleDuplicates: 0,
  settledPrecedents: 3,
};
const withPolicy = (changes: object) => ({
  policy: { ...allowed.policy, ...changes } as Input['policy'],
});

describe('policy gate', () => {
  it('allows a routine case that meets every condition', () => {
    expect(decide(allowed).automatic).toBe(true);
  });

  it('explains every check, also after the first one that stopped it', () => {
    const { rule, checks } = decide({
      ...allowed,
      assessment: { ...assessment, needsSiteVisit: true, confidence: 0.5 },
    });
    expect(rule).toBe('Someone must visit the place');
    expect(checks.filter((c) => !c.passed)).toEqual([
      expect.objectContaining({ found: 'visit needed' }),
      expect.objectContaining({ found: '0.5, limit 0.85' }),
    ]);
  });

  it.each<[string, Partial<Input>]>([
    ['category gone', { policy: null }],
    ['protected', withPolicy({ identityProtected: true })],
    ['local review rule', withPolicy({ reviewRequired: true })],
    [
      'not eligible',
      withPolicy({ category: { ...category, autoResolutionAllowed: false } }),
    ],
    [
      'evidence needed',
      withPolicy({ category: { ...category, evidenceMode: 'OFFICER_NOTE' } }),
    ],
    ['no assessment', { assessment: null }],
    ['sensitive text', { assessment: { ...assessment, sensitive: true } }],
    [
      'instructions in text',
      { assessment: { ...assessment, embeddedInstructions: true } },
    ],
    ['wrong category', { assessment: { ...assessment, categoryFits: false } }],
    ['site visit', { assessment: { ...assessment, needsSiteVisit: true } }],
    [
      'other department',
      {
        assessment: {
          ...assessment,
          otherWork: [
            {
              categoryId: 'C',
              title: 't',
              waitsForMain: false,
              priority: 'LOW',
              reason: 'r',
            },
          ],
        },
      },
    ],
    ['no threshold', { threshold: null }],
    ['low confidence', { assessment: { ...assessment, confidence: 0.84 } }],
    ['impossible confidence', { assessment: { ...assessment, confidence: 9 } }],
    ['not a number', { assessment: { ...assessment, confidence: NaN } }],
    ['possible duplicate', { possibleDuplicates: 1 }],
    ['few precedents', { settledPrecedents: 2 }],
  ])('sends to a person: %s', (_, change) => {
    expect(decide({ ...allowed, ...change }).automatic).toBe(false);
  });
});

describe('duplicates', () => {
  const at = (hours: number, locality: string | null) => ({
    locality,
    submittedAt: new Date(hours * 3_600_000),
  });
  it('needs the same meaning, a matching place and a close time', () => {
    const near = scoreDuplicate(
      at(0, 'Shivaji Nagar'),
      at(2, 'shivaji-nagar'),
      0.9,
    );
    expect(near).toMatchObject({ place: 1, minutesApart: 120 });
    expect(scoreDuplicate(at(0, 'A'), at(0, 'B'), 1)).toBeNull();
    expect(scoreDuplicate(at(0, 'A'), at(2, 'A'), 0.7)).toBeNull();
    expect(scoreDuplicate(at(0, 'A'), at(2, 'A'), 0.82)).not.toBeNull();
    expect(scoreDuplicate(at(0, 'A'), at(2, 'A'), 0.82, 0.85)).toBeNull();
    expect(scoreDuplicate(at(0, null), at(24 * 13, null), 0.85)).toBeNull();
    // The same place in another script, or described more exactly, is still suggested.
    for (const place of ['शिवाजी नगर', 'Shivaji Nagar, bus stand']) {
      expect(
        scoreDuplicate(at(0, 'Shivaji Nagar'), at(2, place), 0.9),
      ).toMatchObject({ place: 0.5 });
    }
    expect(
      scoreDuplicate(at(0, 'Shivaji Nagar'), at(2, 'Gandhi Nagar'), 0.95),
    ).toBeNull();
  });
});

describe('forecast', () => {
  it('uses past durations and stays silent with too few', () => {
    const start = new Date(0);
    expect(forecast(start, 3, [9, 9, 9, 9])).toBeNull();
    expect(forecast(start, 3, [1, 4, 5, 6])?.atRisk).toBeUndefined();
    expect(forecast(start, 3, [1, 4, 5, 6, 7])).toMatchObject({
      breachProbability: 0.8,
      sampleSize: 5,
      atRisk: true,
      predictedResolutionAt: new Date(5 * 86_400_000),
    });
  });
});
