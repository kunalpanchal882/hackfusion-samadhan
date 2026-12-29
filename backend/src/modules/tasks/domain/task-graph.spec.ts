import { hasCycle, isHandoffLoop } from './task-graph.js';

describe('task graph', () => {
  it('finds direct and indirect cycles', () => {
    expect(
      hasCycle(
        new Map([
          ['road', ['pipe']],
          ['pipe', []],
        ]),
      ),
    ).toBe(false);
    expect(hasCycle(new Map([['a', ['a']]]))).toBe(true);
    expect(
      hasCycle(
        new Map([
          ['a', ['b']],
          ['b', ['c']],
          ['c', ['a']],
        ]),
      ),
    ).toBe(true);
    // A shared prerequisite is not a cycle.
    expect(
      hasCycle(
        new Map([
          ['a', ['b', 'c']],
          ['b', ['d']],
          ['c', ['d']],
        ]),
      ),
    ).toBe(false);
  });

  it('detects a return without progress, however long the loop', () => {
    const passed = [
      { fromDepartmentId: 'A', progressVersion: 0 },
      { fromDepartmentId: 'B', progressVersion: 0 },
    ];
    expect(isHandoffLoop('A', 0, passed)).toBe(true);
    expect(isHandoffLoop('C', 0, passed)).toBe(false);
    expect(isHandoffLoop('A', 1, passed)).toBe(false);
  });
});
