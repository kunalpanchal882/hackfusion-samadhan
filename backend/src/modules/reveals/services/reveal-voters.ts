import type { Prisma } from '../../../generated/prisma/client.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { requireDepartment } from '../../case-core/case-access.js';

/** Cases on which this department does not work, so its supervisor can vote about them. */
export function votableCases(actor: Actor): Prisma.GrievanceWhereInput {
  const departmentId = requireDepartment(actor);
  return {
    departmentId: { not: departmentId },
    tasks: { none: { departmentId } },
  };
}

/** Active supervisors of every department that does not work on the case. */
export async function findVoters(
  tx: Prisma.TransactionClient,
  grievanceId: string,
): Promise<string[]> {
  const { departmentId, tasks } = await tx.grievance.findUniqueOrThrow({
    where: { id: grievanceId },
    select: { departmentId: true, tasks: { select: { departmentId: true } } },
  });
  const involved = [departmentId, ...tasks.map((task) => task.departmentId)];
  const voters = await tx.user.findMany({
    where: {
      role: 'SUPERVISOR',
      disabledAt: null,
      departmentId: { notIn: involved.filter((id) => id !== null) },
    },
    select: { id: true },
  });
  return voters.map(({ id }) => id);
}
