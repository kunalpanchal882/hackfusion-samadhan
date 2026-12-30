import { answerBy, planResult } from './plan-result.js';

const yes = (departmentId: string) => ({ departmentId, agree: true });
const no = (departmentId: string) => ({ departmentId, agree: false });
const departmentIds = ['water', 'road', 'light'];

describe('the order of work', () => {
  it.each([
    ['waits for the last answer', [yes('water'), yes('road')], false, 'OPEN'],
    ['settles when all agree', departmentIds.map(yes), false, 'AGREED'],
    ['goes up after one objection', [no('road')], false, 'DISPUTED'],
    ['goes up when the time is over', [yes('water')], true, 'DISPUTED'],
    ['ignores a department that left', [no('waste')], false, 'OPEN'],
  ])('%s', (_, answers, ended, result) => {
    expect(planResult({ departmentIds, answers, ended })).toBe(result);
  });

  it('needs no agreement with one department left', () => {
    expect(
      planResult({ departmentIds: ['water'], answers: [], ended: true }),
    ).toBe('AGREED');
  });
});

describe('the time to answer', () => {
  const now = new Date('2026-12-30T10:00:00Z');
  it('is short when a task is very urgent', () => {
    expect(answerBy(now, ['LOW', 'CRITICAL'], null).toISOString()).toBe(
      '2026-12-30T10:30:00.000Z',
    );
    expect(answerBy(now, ['HIGH'], null).toISOString()).toBe(
      '2026-12-31T10:00:00.000Z',
    );
  });
  it('is never extended by another order', () => {
    const running = new Date('2026-12-30T10:05:00Z');
    expect(answerBy(now, ['LOW'], running)).toEqual(running);
    expect(
      answerBy(
        now,
        ['CRITICAL'],
        new Date('2026-12-31T09:00:00Z'),
      ).toISOString(),
    ).toBe('2026-12-30T10:30:00.000Z');
  });
});
