import { describe, expect, it } from 'vitest';
import { wholeSamples } from './whole-samples.js';

async function cut(...pieces: number[][]) {
  async function* stream() {
    for (const piece of pieces) yield await Promise.resolve(Buffer.from(piece));
  }
  const result: number[][] = [];
  for await (const piece of wholeSamples(stream())) result.push([...piece]);
  return result;
}

describe('wholeSamples', () => {
  it('moves half a value to the next piece', async () => {
    expect(await cut([1, 2, 3], [4, 5], [6, 7, 8])).toEqual([
      [1, 2],
      [3, 4],
      [5, 6, 7, 8],
    ]);
  });

  it('waits when a piece is only half a value', async () => {
    expect(await cut([1], [], [2, 3, 4])).toEqual([[1, 2, 3, 4]]);
  });

  it('drops half a value at the end, so the next passage starts clean', async () => {
    expect(await cut([1, 2, 3])).toEqual([[1, 2]]);
  });
});
