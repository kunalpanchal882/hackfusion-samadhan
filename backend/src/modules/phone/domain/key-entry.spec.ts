import { addKeys, saysDigits, wantsToStop } from './key-entry.js';

describe('Typing a code or number', () => {
  it('joins parts, and a star starts again', () => {
    expect(addKeys('123', '456')).toBe('123456');
    expect(addKeys('129', '*')).toBe('');
    expect(addKeys('129', '*123')).toBe('123');
    expect(addKeys('', '99*12*345')).toBe('345');
  });

  it('stops for a single 0, not for a 0 inside a code', () => {
    expect(wantsToStop(addKeys('', '0'))).toBe(true);
    expect(wantsToStop(addKeys('12', '*0'))).toBe(true);
    expect(wantsToStop(addKeys('12', '0'))).toBe(false);
  });

  it('recognises a code that is said aloud', () => {
    for (const text of ['It is 482913', '4 8 2 9 1 3', '4, 8, 2', '४ ८ २ ९']) {
      expect(saysDigits(text)).toBe(true);
    }
    expect(saysDigits('2 men are at gate 4')).toBe(false);
  });
});
