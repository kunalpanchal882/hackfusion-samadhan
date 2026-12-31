import type { Actor } from '../../auth/decorators/actor.js';
import { blockerOf } from './group-rules.js';

const officer = { userId: 'me', role: 'OFFICER', departmentId: 'D1' } as Actor;
const supervisor = { ...officer, role: 'SUPERVISOR' } as Actor;
const senior = { userId: 's', role: 'SENIOR_OFFICER' } as Actor;
const item = {
  status: 'ASSIGNED',
  sensitive: false,
  identityHiding: false,
  departmentId: 'D1',
  assigneeId: 'me',
};

describe('blockerOf', () => {
  it('lets the lead finish an open case', () => {
    expect(blockerOf(officer, item)).toBeNull();
    expect(blockerOf(officer, { ...item, assigneeId: null })).toBeNull();
    expect(blockerOf(senior, { ...item, departmentId: 'D2' })).toBeNull();
  });

  it("leaves a colleague's case to that colleague or the supervisor", () => {
    const theirs = { ...item, assigneeId: 'other' };
    expect(blockerOf(officer, theirs)).toBe('NOT_YOURS');
    expect(blockerOf(supervisor, theirs)).toBeNull();
    expect(blockerOf(supervisor, { ...item, departmentId: 'D2' })).toBe(
      'NOT_YOURS',
    );
  });

  it('never finishes a protected or unreviewed case with the rest', () => {
    expect(blockerOf(senior, { ...item, sensitive: true })).toBe('PROTECTED');
    expect(blockerOf(senior, { ...item, identityHiding: true })).toBe(
      'PROTECTED',
    );
    expect(blockerOf(senior, { ...item, status: 'HUMAN_REVIEW' })).toBe(
      'REVIEW',
    );
  });
});
