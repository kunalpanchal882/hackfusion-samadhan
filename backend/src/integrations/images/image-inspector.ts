import { Injectable, Logger } from '@nestjs/common';
import exifr from 'exifr';
import sharp from 'sharp';
import { MODEL_IMAGE_SIZE } from '../../constants/evidence.js';
import { fingerprints } from './fingerprint.js';

export interface ImageFacts {
  /** Joined with commas. The first one covers the whole picture. */
  perceptualHash: string | null;
  capturedAt: Date | null;
  latitude: number | null;
  longitude: number | null;
}

const COMPARE_SIZE = 160;
/** Refuses pictures that unpack to a huge size. */
const MAX_PIXELS = 60_000_000;

@Injectable()
export class ImageInspector {
  private readonly logger = new Logger(ImageInspector.name);

  /** Reads what the file itself says. Missing facts are normal and prove nothing. */
  async inspect(content: Buffer): Promise<ImageFacts> {
    const [perceptualHash, tags, place] = await Promise.all([
      this.fingerprint(content),
      this.tags(content),
      this.place(content),
    ]);
    const taken: unknown = tags?.DateTimeOriginal;
    const { latitude, longitude } = place ?? {};
    const located =
      Number.isFinite(latitude) &&
      Number.isFinite(longitude) &&
      Math.abs(latitude!) <= 90 &&
      Math.abs(longitude!) <= 180;
    return {
      perceptualHash,
      capturedAt: typeof taken === 'string' ? toIndiaTime(taken, tags) : null,
      latitude: located ? latitude! : null,
      longitude: located ? longitude! : null,
    };
  }

  /** A small copy for the model, without the location and camera data of the original. */
  forModel(content: Buffer): Promise<Buffer> {
    return sharp(content, { limitInputPixels: MAX_PIXELS })
      .rotate()
      .resize({
        width: MODEL_IMAGE_SIZE,
        height: MODEL_IMAGE_SIZE,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .jpeg({ quality: 80 })
      .toBuffer();
  }

  private async fingerprint(content: Buffer): Promise<string | null> {
    try {
      const { data, info } = await sharp(content, {
        limitInputPixels: MAX_PIXELS,
      })
        .rotate()
        .greyscale()
        .resize({ width: COMPARE_SIZE, height: COMPARE_SIZE, fit: 'inside' })
        .raw()
        .toBuffer({ resolveWithObject: true });
      // Nearly one colour: a covered lens or a blank wall. It would match other blank pictures.
      const { channels } = await sharp(data, {
        raw: { width: info.width, height: info.height, channels: 1 },
      }).stats();
      if (channels[0].stdev < 4) return null;
      return fingerprints({
        data,
        width: info.width,
        height: info.height,
      }).join(',');
    } catch (error) {
      this.logger.warn(`Picture not readable: ${(error as Error).name}`);
      return null;
    }
  }

  private async tags(content: Buffer) {
    try {
      return (await exifr.parse(content, {
        pick: ['DateTimeOriginal', 'OffsetTimeOriginal'],
        reviveValues: false,
      })) as
        { DateTimeOriginal?: string; OffsetTimeOriginal?: string } | undefined;
    } catch {
      return undefined;
    }
  }

  /** A separate call, because `pick` above would also filter out the location. */
  private async place(content: Buffer) {
    try {
      return (await exifr.gps(content)) as
        { latitude?: number; longitude?: number } | undefined;
    } catch {
      return undefined;
    }
  }
}

/** Cameras write local time, usually without an offset. Photos here are taken in India. */
function toIndiaTime(
  text: string,
  tags?: { OffsetTimeOriginal?: string },
): Date | null {
  const parts = /^(\d{4})[:-](\d\d)[:-](\d\d)[ T](\d\d:\d\d:\d\d)/.exec(text);
  if (!parts) return null;
  const offset = /^[+-]\d\d:\d\d$/.test(tags?.OffsetTimeOriginal ?? '')
    ? tags!.OffsetTimeOriginal
    : '+05:30';
  const date = new Date(
    `${parts[1]}-${parts[2]}-${parts[3]}T${parts[4]}${offset}`,
  );
  return Number.isNaN(date.getTime()) ? null : date;
}
