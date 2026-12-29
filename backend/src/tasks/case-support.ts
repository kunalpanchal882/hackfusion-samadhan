import type { Prisma, UserRole } from '../generated/prisma/client.js';

type Tx = Prisma.TransactionClient;

export const FINISHED_CASE = ['RESOLVED', 'CLOSED', 'CANCELLED'] as const;
export const OPEN_TASK = ['PENDING', 'IN_PROGRESS'] as const;

/** Serializes changes to one ticket, so tasks and transfers cannot race. */
export const lockCase = (tx: Tx, grievanceId: string) =>
  tx.$queryRaw`SELECT 1 FROM "Grievance" WHERE id = ${grievanceId} FOR UPDATE`;

/** The active officer in the department with the fewest open tasks, or null for the shared queue. */
export async function pickDutyOfficer(
  tx: Tx,
  departmentId: string,
): Promise<string | null> {
  const officers = await tx.user.findMany({
    where: { role: 'OFFICER', departmentId, disabledAt: null },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      _count: {
        select: { tasks: { where: { status: { in: [...OPEN_TASK] } } } },
      },
    },
  });
  return leastLoaded(officers, (officer) => officer._count.tasks);
}

/** The active senior officer holding the fewest stopped tasks, or null if there is none. */
export async function pickSeniorOfficer(tx: Tx): Promise<string | null> {
  const officers = await tx.user.findMany({
    where: { role: 'SENIOR_OFFICER', disabledAt: null },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: { id: true, _count: { select: { heldTasks: true } } },
  });
  return leastLoaded(officers, (officer) => officer._count.heldTasks);
}

function leastLoaded<T extends { id: string }>(
  people: T[],
  load: (person: T) => number,
): string | null {
  // `sort` is stable, so ties keep the oldest account first.
  return [...people].sort((a, b) => load(a) - load(b))[0]?.id ?? null;
}

export const activeStaff = (
  tx: Tx,
  role: UserRole,
  departmentId?: string,
): Promise<{ id: string }[]> =>
  tx.user.findMany({
    where: { role, departmentId, disabledAt: null },
    select: { id: true },
  });

/**
 * Adds in-app notifications in the same transaction as the change. Repeating an event for the
 * same person has no effect. Never put complaint text or identity details in `variables`.
 */
export function notify(
  tx: Tx,
  recipientIds: string[],
  event: {
    topic: string;
    key: string;
    grievanceId: string;
    variables?: Prisma.InputJsonObject;
  },
) {
  return tx.notification.createMany({
    skipDuplicates: true,
    data: [...new Set(recipientIds)].map((recipientId) => ({
      recipientId,
      topic: event.topic,
      deduplicationKey: event.key,
      grievanceId: event.grievanceId,
      variables: event.variables ?? {},
    })),
  });
}

/** Queues one mock webhook call. The key is unique, so a repeat never creates a second order. */
export async function queueWorkOrder(
  tx: Tx,
  order: {
    key: string;
    kind: 'ROUTE' | 'TRANSFER';
    grievanceId: string;
    taskId: string;
    departmentId: string;
    dueAt: Date;
  },
) {
  const { mockWebhookId } = await tx.department.findUniqueOrThrow({
    where: { id: order.departmentId },
    select: { mockWebhookId: true },
  });
  await tx.workOrder.createMany({
    skipDuplicates: true,
    data: {
      deduplicationKey: order.key,
      kind: order.kind,
      grievanceId: order.grievanceId,
      taskId: order.taskId,
      departmentId: order.departmentId,
      mockWebhookId,
      payload: {
        taskId: order.taskId,
        departmentId: order.departmentId,
        dueAt: order.dueAt.toISOString(),
      },
    },
  });
}
