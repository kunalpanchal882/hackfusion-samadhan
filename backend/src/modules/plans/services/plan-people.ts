import type { Prisma } from '../../../generated/prisma/client.js';
import { OPEN_TASK } from '../../case-core/case-status.js';

type Tx = Prisma.TransactionClient;

/** The departments that still have work on the case. Only they have to agree on its order. */
export async function openDepartments(
  tx: Tx,
  grievanceId: string,
): Promise<string[]> {
  const tasks = await tx.departmentTask.findMany({
    where: { grievanceId, status: { in: [...OPEN_TASK] } },
    select: { departmentId: true },
    distinct: ['departmentId'],
  });
  return tasks.map(({ departmentId }) => departmentId);
}

/** A department answers through any of its supervisors. */
export async function supervisorsOf(
  tx: Tx,
  departmentIds: string[],
): Promise<string[]> {
  const people = await tx.user.findMany({
    where: {
      role: 'SUPERVISOR',
      disabledAt: null,
      departmentId: { in: departmentIds },
    },
    select: { id: true },
  });
  return people.map(({ id }) => id);
}
