import sharp, { type Sharp } from 'sharp';

/** Repeatable random numbers, so a failing test fails every time. */
function random(seed: number) {
  let state = seed * 2654435761;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A picture with large and small shapes. The same seed always gives the same scene. */
export function scene(seed: number, extra = ''): Sharp {
  const next = random(seed);
  const shapes = Array.from({ length: 60 }, (_, index) => {
    const size = 160 * (1 - index / 75);
    const grey = Math.floor(next() * 256);
    const x = Math.floor(next() * 640);
    const y = Math.floor(next() * 480);
    const fill = `rgb(${grey},${Math.floor(grey * 0.9)},${Math.floor(next() * 256)})`;
    return next() > 0.5
      ? `<circle cx="${x}" cy="${y}" r="${size * next()}" fill="${fill}"/>`
      : `<rect x="${x - size / 2}" y="${y - size / 2}" width="${size}" height="${size * next()}" fill="${fill}"/>`;
  });
  return sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><rect width="640" height="480" fill="#888"/>${shapes.join('')}${extra}</svg>`,
    ),
  );
}
