import type { Prisma } from '../../generated/prisma/client.js';

/**
 * The date promised for the whole case. The lead department keeps its own date on its task, but
 * the citizen gets one date that also leaves time for every other department that must act.
 */
export async function finishDate(
  tx: Prisma.TransactionClient,
  grievanceId: string,
  leadDueAt: Date,
): Promise<Date> {
  const { _max } = await tx.departmentTask.aggregate({
    where: {
      grievanceId,
      primary: false,
      required: true,
      status: { not: 'CANCELLED' },
    },
    _max: { dueAt: true },
  });
  return _max.dueAt && _max.dueAt > leadDueAt ? _max.dueAt : leadDueAt;
}
