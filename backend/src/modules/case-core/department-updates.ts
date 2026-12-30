import type { Topic } from '../../constants/notifications/topics.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { recordHistory } from './case-events.js';
import { notifyCitizen } from './citizen-updates.js';

const UPDATES = {
  DEPARTMENT_ADDED: { topic: 'case.department-added', reason: 'joined' },
  DEPARTMENT_STARTED: { topic: 'case.started', reason: 'started work' },
  DEPARTMENT_FINISHED: {
    topic: 'case.department-finished',
    reason: 'finished its part',
  },
} satisfies Record<string, { topic: Topic; reason: string }>;

/** One department joined a case, began or finished. The citizen follows each one by name. */
export async function recordDepartment(
  tx: Prisma.TransactionClient,
  grievanceId: string,
  departmentId: string,
  event: keyof typeof UPDATES,
  now: Date,
) {
  const item = await tx.grievance.findUniqueOrThrow({
    where: { id: grievanceId },
  });
  const { name } = await tx.department.findUniqueOrThrow({
    where: { id: departmentId },
    select: { name: true },
  });
  const { topic, reason } = UPDATES[event];
  const entry = await recordHistory(
    tx,
    item,
    now,
    event,
    `${name} ${reason}.`,
    { departmentId },
  );
  await notifyCitizen(tx, grievanceId, topic, entry.id, { department: name });
}
