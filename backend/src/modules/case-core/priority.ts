import type { Priority } from '../../generated/prisma/client.js';

const LEVELS: Priority[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

export const highestPriority = (...levels: Priority[]): Priority =>
  LEVELS[Math.max(...levels.map((level) => LEVELS.indexOf(level)))];

export interface PlannedTask {
  id: string;
  priority: Priority;
  dependsOn: string[];
}

/**
 * A task that others wait for is at least as urgent as they are. Otherwise urgent work would stand
 * still behind work that nobody hurries with. The links must not form a cycle.
 */
export function withBlockersRaised<T extends PlannedTask>(tasks: T[]): T[] {
  const raised = new Map<string, Priority>();
  const levelOf = (task: PlannedTask): Priority => {
    const known = raised.get(task.id);
    if (known) return known;
    const waiting = tasks.filter(({ dependsOn }) =>
      dependsOn.includes(task.id),
    );
    const level = highestPriority(task.priority, ...waiting.map(levelOf));
    raised.set(task.id, level);
    return level;
  };
  return tasks.map((task) => ({ ...task, priority: levelOf(task) }));
}
