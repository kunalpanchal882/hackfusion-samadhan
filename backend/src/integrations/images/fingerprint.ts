/** One grey value per pixel, row by row. */
export interface GreyImage {
  data: Uint8Array;
  width: number;
  height: number;
}

const COLUMNS = 9;
const ROWS = 8;
/** Crops this small or smaller share too little with the original to compare. */
const SCALES = [0.9, 0.8, 0.7, 0.6, 0.5];
const POSITIONS = 5;

/**
 * Fingerprints of the whole picture, then of parts of it. The first one matches a resized or
 * recompressed copy. The others match a crop: the whole of the crop looks like a part of the
 * original.
 */
export function fingerprints(image: GreyImage): string[] {
  const sums = integral(image);
  const result = [hashWindow(image, sums, 0, 0, 1)];
  for (const scale of SCALES) {
    for (let row = 0; row < POSITIONS; row++) {
      for (let column = 0; column < POSITIONS; column++) {
        const step = (1 - scale) / (POSITIONS - 1);
        result.push(hashWindow(image, sums, column * step, row * step, scale));
      }
    }
  }
  return result;
}

/** Number of different bits, from 0 (same) to 64. */
export function distance(a: string, b: string): number {
  let bits = BigInt(`0x${a}`) ^ BigInt(`0x${b}`);
  let count = 0;
  for (; bits > 0n; bits &= bits - 1n) count++;
  return count;
}

/** Compares brightness of neighbouring cells, so lighting and compression matter little. */
function hashWindow(
  { width, height }: GreyImage,
  sums: Float64Array,
  left: number,
  top: number,
  scale: number,
): string {
  const cell = (column: number, row: number) => {
    const x0 = Math.floor((left + (scale * column) / COLUMNS) * width);
    const x1 = Math.floor((left + (scale * (column + 1)) / COLUMNS) * width);
    const y0 = Math.floor((top + (scale * row) / ROWS) * height);
    const y1 = Math.floor((top + (scale * (row + 1)) / ROWS) * height);
    const at = (x: number, y: number) => sums[y * (width + 1) + x];
    const area = Math.max(1, (x1 - x0) * (y1 - y0));
    return (at(x1, y1) - at(x0, y1) - at(x1, y0) + at(x0, y0)) / area;
  };
  let bits = 0n;
  for (let row = 0; row < ROWS; row++) {
    for (let column = 0; column < COLUMNS - 1; column++) {
      bits =
        (bits << 1n) | (cell(column, row) > cell(column + 1, row) ? 1n : 0n);
    }
  }
  return bits.toString(16).padStart(16, '0');
}

/** Running totals, so the brightness of any rectangle takes four lookups. */
function integral({ data, width, height }: GreyImage): Float64Array {
  const sums = new Float64Array((width + 1) * (height + 1));
  for (let y = 0; y < height; y++) {
    let rowTotal = 0;
    for (let x = 0; x < width; x++) {
      rowTotal += data[y * width + x];
      sums[(y + 1) * (width + 1) + x + 1] =
        sums[y * (width + 1) + x + 1] + rowTotal;
    }
  }
  return sums;
}
