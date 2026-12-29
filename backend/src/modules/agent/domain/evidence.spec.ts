import sharp from 'sharp';
import { scene } from '../../../../test/synthetic-photo.js';
import { ImageInspector } from '../../../integrations/images/image-inspector.js';
import {
  type Comparison,
  copyDistance,
  isCopy,
  type Photo,
  weighEvidence,
} from './evidence.js';

const inspector = new ImageInspector();
const photoOf = async (content: Buffer): Promise<Photo> => ({
  sha256: null,
  ...(await inspector.inspect(content)),
});

describe('copies', () => {
  it('finds a resized and a cropped copy, but not another scene', async () => {
    const original = await scene(1).jpeg().toBuffer();
    const a = await photoOf(original);
    const resized = await sharp(original)
      .resize(300)
      .jpeg({ quality: 40 })
      .toBuffer();
    const cropped = await sharp(original)
      .extract({ left: 40, top: 30, width: 540, height: 405 })
      .jpeg({ quality: 60 })
      .toBuffer();
    expect(isCopy(a, await photoOf(resized))).toBe(true);
    expect(isCopy(a, await photoOf(cropped))).toBe(true);
    for (let other = 2; other < 12; other++) {
      expect(
        isCopy(a, await photoOf(await scene(other).jpeg().toBuffer())),
      ).toBe(false);
    }
  });

  it('does not compare blank or unreadable pictures', async () => {
    const blank = await photoOf(
      await sharp({
        create: { width: 300, height: 300, channels: 3, background: '#777' },
      })
        .png()
        .toBuffer(),
    );
    expect(blank.perceptualHash).toBeNull();
    expect(copyDistance(blank, blank)).toBe(Infinity);
    expect((await photoOf(Buffer.from('broken'))).perceptualHash).toBeNull();
  });
});

describe('camera data', () => {
  it('reads the time as India time unless the photo says otherwise', async () => {
    const withTime = (exif: Record<string, string>) =>
      scene(3)
        .withExif({ IFD2: exif })
        .jpeg()
        .toBuffer()
        .then((content: Buffer) => inspector.inspect(content));
    expect(
      (await withTime({ DateTimeOriginal: '2026:12:30 10:00:00' })).capturedAt,
    ).toEqual(new Date('2026-12-30T04:30:00Z'));
    expect(
      (
        await withTime({
          DateTimeOriginal: '2026:12:30 10:00:00',
          OffsetTimeOriginal: '+00:00',
        })
      ).capturedAt,
    ).toEqual(new Date('2026-12-30T10:00:00Z'));
  });
});

describe('location', () => {
  it('reads where a photo was taken from its header', async () => {
    const content = await scene(4)
      .withExif({
        IFD3: {
          GPSLatitudeRef: 'N',
          GPSLatitude: '19/1 9/1 36/1',
          GPSLongitudeRef: 'E',
          GPSLongitude: '77/1 18/1 36/1',
        },
      })
      .jpeg()
      .toBuffer();
    const facts = await inspector.inspect(content);
    expect(facts.latitude).toBeCloseTo(19.16);
    expect(facts.longitude).toBeCloseTo(77.31);
    expect(facts.capturedAt).toBeNull();
    // The copy sent to a model carries none of this.
    const shared = await inspector.inspect(await inspector.forModel(content));
    expect(shared.latitude).toBeNull();
  });
});

describe('weighEvidence', () => {
  const seen: Comparison = {
    samePlace: 'yes',
    problemBefore: 'yes',
    problemAfter: 'no',
    change: 'The hole is filled.',
  };
  const place = { latitude: 19.16, longitude: 77.31 };
  const before: Photo = {
    sha256: 'a',
    perceptualHash: '0000000000000000',
    capturedAt: new Date('2026-12-28T06:00:00Z'),
    ...place,
  };
  const after: Photo = {
    ...before,
    sha256: 'b',
    perceptualHash: 'ffffffffffffffff',
    capturedAt: new Date('2026-12-29T06:00:00Z'),
  };
  const weigh = (change: Partial<Parameters<typeof weighEvidence>[0]> = {}) =>
    weighEvidence({
      before,
      after,
      reused: null,
      workStartedAt: new Date('2026-12-28T00:00:00Z'),
      now: new Date('2026-12-29T07:00:00Z'),
      comparison: seen,
      ...change,
    });

  it('accepts a clear repair as plausible and explains why', () => {
    expect(weigh()).toEqual({
      verdict: 'PLAUSIBLE',
      suspicious: [],
      uncertain: [],
      matched: [
        'The after photo was taken after the work could start.',
        'Both photos were taken at the same location.',
        'Both photos seem to show one place.',
        'The problem is no longer visible in the after photo.',
      ],
    });
  });

  it.each<[string, Partial<Parameters<typeof weighEvidence>[0]>]>([
    ['reused elsewhere', { reused: 'another-case' }],
    ['reused here', { reused: 'this-case' }],
    ['same picture', { after: { ...after, sha256: 'a' } }],
    [
      'nearly the same picture',
      { after: { ...after, perceptualHash: '0000000000000003' } },
    ],
    ['too old', { after: { ...after, capturedAt: new Date('2026-12-01') } }],
    [
      'from the future',
      { after: { ...after, capturedAt: new Date('2027-06-01') } },
    ],
    ['another location', { after: { ...after, latitude: 19.2 } }],
    ['another place', { comparison: { ...seen, samePlace: 'no' } }],
    ['problem remains', { comparison: { ...seen, problemAfter: 'yes' } }],
  ])('marks as suspicious: %s', (_, change) => {
    expect(weigh(change).verdict).toBe('SUSPICIOUS');
  });

  it.each<[string, Partial<Parameters<typeof weighEvidence>[0]>]>([
    ['no time', { after: { ...after, capturedAt: null } }],
    ['no model', { comparison: null }],
    ['unclear place', { comparison: { ...seen, samePlace: 'unclear' } }],
    ['unclear result', { comparison: { ...seen, problemAfter: 'unclear' } }],
    ['problem never visible', { comparison: { ...seen, problemBefore: 'no' } }],
  ])('asks for more without blame: %s', (_, change) => {
    const result = weigh(change);
    expect(result.verdict).toBe('NEEDS_MORE_EVIDENCE');
    expect(result.suspicious).toEqual([]);
    expect(result.uncertain.length).toBeGreaterThan(0);
  });

  it('still trusts a clear repair without a location', () => {
    const result = weigh({ after: { ...after, latitude: null } });
    expect(result.verdict).toBe('PLAUSIBLE');
    expect(result.uncertain).toEqual(['At least one photo has no location.']);
  });
});
