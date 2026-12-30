import type { Prisma } from '../../generated/prisma/client.js';
import { OPEN_TASK } from './case-status.js';
import { highestPriority, withBlockersRaised } from './priority.js';

type Tx = Prisma.TransactionClient;

/**
 * Raises tasks that hold up more urgent ones, and the case when one of its tasks is more urgent
 * than the case itself. Call it after any change of a priority or of the order.
 */
export async function alignPriorities(tx: Tx, grievanceId: string) {
  const { priority, tasks } = await tx.grievance.findUniqueOrThrow({
    where: { id: grievanceId },
    select: {
      priority: true,
      tasks: {
        where: { status: { in: [...OPEN_TASK] } },
        select: {
          id: true,
          priority: true,
          dependsOn: { select: { dependsOnId: true } },
        },
      },
    },
  });
  const raised = withBlockersRaised(
    tasks.map((task) => ({
      ...task,
      dependsOn: task.dependsOn.map(({ dependsOnId }) => dependsOnId),
    })),
  );
  for (const [index, task] of raised.entries()) {
    if (task.priority === tasks[index].priority) continue;
    await tx.departmentTask.update({
      where: { id: task.id },
      data: { priority: task.priority },
    });
  }
  if (raised.length === 0) return;
  const highest = highestPriority(
    priority ?? 'LOW',
    ...raised.map((task) => task.priority),
  );
  if (highest !== priority) {
    await tx.grievance.update({
      where: { id: grievanceId },
      data: { priority: highest },
    });
  }
}
