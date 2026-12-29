import { describe, expect, it } from 'vitest';
import { dueState } from './due-state.js';

const now = new Date('2026-03-10T10:00:00+05:30');

describe('dueState', () => {
  it('is due today until the deadline passes', () => {
    expect(dueState(new Date('2026-03-10T18:00:00+05:30'), now)).toEqual({
      overdue: false,
      dueToday: true,
    });
    expect(dueState(new Date('2026-03-10T09:59:00+05:30'), now)).toEqual({
      overdue: true,
      dueToday: false,
    });
  });

  it('uses the day in India, not the day in UTC', () => {
    // Both are 10 March in UTC.
    const earlyNextDay = new Date('2026-03-11T01:00:00+05:30');
    expect(dueState(earlyNextDay, now).dueToday).toBe(false);
  });

  it('is neither without a running deadline', () => {
    expect(dueState(null, now)).toEqual({ overdue: false, dueToday: false });
  });
});
