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

type Tx = Prisma.TransactionClient;

/** Active supervisors of every department that does not work on the case. */
export const findVoters = async (tx: Tx, grievanceId: string) =>
  supervisors(tx, { notIn: await departmentsOn(tx, grievanceId) });

/** Active supervisors of the departments that work on the case. */
export const findCaseSupervisors = async (tx: Tx, grievanceId: string) =>
  supervisors(tx, { in: await departmentsOn(tx, grievanceId) });

async function departmentsOn(tx: Tx, grievanceId: string): Promise<string[]> {
  const { departmentId, tasks } = await tx.grievance.findUniqueOrThrow({
    where: { id: grievanceId },
    select: { departmentId: true, tasks: { select: { departmentId: true } } },
  });
  const involved = [departmentId, ...tasks.map((task) => task.departmentId)];
  return involved.filter((id) => id !== null);
}

async function supervisors(
  tx: Tx,
  departmentId: Prisma.StringNullableFilter,
): Promise<string[]> {
  const found = await tx.user.findMany({
    where: { role: 'SUPERVISOR', disabledAt: null, departmentId },
    select: { id: true },
    orderBy: [{ departmentId: 'asc' }, { id: 'asc' }],
  });
  return found.map(({ id }) => id);
}
