import type { CaseDepartment } from '@hackfusion/shared';
import type { Prisma } from '../../../generated/prisma/client.js';

export const departmentTasks = {
  where: { status: { not: 'CANCELLED' } },
  orderBy: [{ primary: 'desc' }, { createdAt: 'asc' }, { id: 'asc' }],
  select: {
    primary: true,
    status: true,
    dueAt: true,
    department: { select: { id: true, name: true } },
    dependsOn: { select: { dependsOn: { select: { status: true } } } },
  },
} satisfies Prisma.Grievance$tasksArgs;
type Task = Prisma.DepartmentTaskGetPayload<typeof departmentTasks>;

/** One line per department, whatever number of tasks it has. Staff titles and notes stay inside. */
export function toDepartments(tasks: Task[]): CaseDepartment[] {
  const names = new Map(tasks.map(({ department: d }) => [d.id, d.name]));
  return [...names].map(([id, name]) => {
    const own = tasks.filter(({ department }) => department.id === id);
    return {
      id,
      name,
      lead: own.some(({ primary }) => primary),
      progress: progressOf(own),
      dueAt: new Date(
        Math.max(...own.map(({ dueAt }) => dueAt.getTime())),
      ).toISOString(),
    };
  });
}

function progressOf(tasks: Task[]): CaseDepartment['progress'] {
  if (tasks.every(({ status }) => status === 'COMPLETED')) return 'DONE';
  if (tasks.some(({ status }) => status !== 'PENDING')) return 'IN_PROGRESS';
  const blocked = tasks.every(({ dependsOn }) =>
    dependsOn.some(({ dependsOn: earlier }) =>
      ['PENDING', 'IN_PROGRESS'].includes(earlier.status),
    ),
  );
  return blocked ? 'WAITING' : 'NOT_STARTED';
}
