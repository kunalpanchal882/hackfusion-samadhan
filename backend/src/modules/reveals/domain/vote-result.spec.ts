import { voteResult } from './vote-result.js';

const count = (
  approvals: number,
  rejections: number,
  waiting: number,
  ended = false,
) => voteResult({ approvals, rejections, waiting, ended });

describe('voteResult', () => {
  it('waits while missing votes can change the result', () => {
    expect(count(3, 0, 4)).toBe('OPEN');
    expect(count(0, 3, 4)).toBe('OPEN');
  });

  it('decides early when they cannot', () => {
    expect(count(4, 0, 3)).toBe('APPROVED');
    expect(count(0, 4, 4)).toBe('REJECTED');
  });

  it('counts the votes given when the time is over', () => {
    expect(count(2, 1, 10, true)).toBe('APPROVED');
    expect(count(1, 2, 10, true)).toBe('REJECTED');
  });

  it('keeps the name hidden after a tie or too few votes', () => {
    expect(count(2, 2, 0)).toBe('REJECTED');
    expect(count(2, 0, 10, true)).toBe('REJECTED');
    expect(count(2, 0, 0)).toBe('REJECTED');
  });
});
