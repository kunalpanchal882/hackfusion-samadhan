/** 16-bit sound: two bytes for each value. */
const SAMPLE_BYTES = 2;

/**
 * The same sound, in pieces that never end in the middle of a value. The network cuts a stream
 * anywhere, and a listener that reads each piece alone hears loud static after an odd one.
 */
export async function* wholeSamples(
  pieces: AsyncIterable<Uint8Array>,
): AsyncGenerator<Uint8Array> {
  let rest = Buffer.alloc(0);
  for await (const piece of pieces) {
    const bytes = Buffer.concat([rest, piece]);
    const end = bytes.length - (bytes.length % SAMPLE_BYTES);
    rest = bytes.subarray(end);
    if (end > 0) yield bytes.subarray(0, end);
  }
  // Half a value at the very end is no sound, and would shift the passage that follows.
}
