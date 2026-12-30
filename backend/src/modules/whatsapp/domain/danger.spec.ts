import { describe, expect, it } from 'vitest';
import { soundsDangerous } from './danger.js';

describe('soundsDangerous', () => {
  it.each([
    'A man is threatening me with a knife',
    'Someone is following and harassing my daughter',
    'एक आदमी चाकू लेकर मुझे धमकी दे रहा है',
    'माझा शेजारी मला जिवे मारण्याची धमकी देत आहे',
    'ek aadmi mujhe dhamki de raha hai',
  ])('finds danger in %s', (text) => {
    expect(soundsDangerous(text)).toBe(true);
  });

  it.each([
    'Pothole at the bus stand',
    'The street light near the market is off',
    'मार्केट के पास कचरा पड़ा है',
    'मार्गावर खड्डा आहे',
    'Sunita Patil',
  ])('finds none in %s', (text) => {
    expect(soundsDangerous(text)).toBe(false);
  });
});
