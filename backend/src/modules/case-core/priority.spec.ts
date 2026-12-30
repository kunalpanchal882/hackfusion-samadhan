import { highestPriority, withBlockersRaised } from './priority.js';

it('only raises a priority', () => {
  expect(highestPriority('HIGH', 'LOW', 'MEDIUM')).toBe('HIGH');
  expect(highestPriority('LOW', 'CRITICAL')).toBe('CRITICAL');
});

it('makes a task as urgent as the work that waits for it', () => {
  const raised = withBlockersRaised([
    { id: 'pipe', priority: 'LOW', dependsOn: [] },
    { id: 'road', priority: 'MEDIUM', dependsOn: ['pipe'] },
    { id: 'signal', priority: 'CRITICAL', dependsOn: ['road'] },
    { id: 'light', priority: 'LOW', dependsOn: [] },
  ]);
  expect(raised.map(({ priority }) => priority)).toEqual([
    'CRITICAL',
    'CRITICAL',
    'CRITICAL',
    'LOW',
  ]);
});

it('leaves a task alone when it is the one that waits', () => {
  const [, road] = withBlockersRaised([
    { id: 'wire', priority: 'CRITICAL', dependsOn: [] },
    { id: 'road', priority: 'LOW', dependsOn: ['wire'] },
  ]);
  expect(road.priority).toBe('LOW');
});
