import type {
  Grievance,
  Prisma,
  UserRole,
} from '../generated/prisma/client.js';

type Tx = Prisma.TransactionClient;

export const FINISHED_CASE = ['RESOLVED', 'CLOSED', 'CANCELLED'] as const;
export const OPEN_TASK = ['PENDING', 'IN_PROGRESS'] as const;

export const isFinished = (status: string) =>
  (FINISHED_CASE as readonly string[]).includes(status);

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

/** The department's active supervisor with the fewest escalated cases, or null. */
export async function pickSupervisor(
  tx: Tx,
  departmentId: string,
): Promise<string | null> {
  const people = await tx.user.findMany({
    where: { role: 'SUPERVISOR', departmentId, disabledAt: null },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: { id: true, _count: { select: { escalatedCases: openCases } } },
  });
  return leastLoaded(people, (person) => person._count.escalatedCases);
}

/** The active senior officer with the fewest cases and stopped tasks, or null. */
export async function pickSeniorOfficer(tx: Tx): Promise<string | null> {
  const officers = await tx.user.findMany({
    where: { role: 'SENIOR_OFFICER', disabledAt: null },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      _count: { select: { heldTasks: true, escalatedCases: openCases } },
    },
  });
  return leastLoaded(
    officers,
    ({ _count }) => _count.heldTasks + _count.escalatedCases,
  );
}

const openCases = { where: { status: { notIn: [...FINISHED_CASE] } } };

function leastLoaded<T extends { id: string }>(
  people: T[],
  load: (person: T) => number,
): string | null {
  // `sort` is stable, so ties keep the oldest account first.
  return [...people].sort((a, b) => load(a) - load(b))[0]?.id ?? null;
}

export async function citizenOf(
  tx: Tx,
  grievanceId: string,
): Promise<string | null> {
  const identity = await tx.grievanceIdentity.findUnique({
    where: { grievanceId },
    select: { conversation: { select: { citizenId: true } } },
  });
  return identity?.conversation.citizenId ?? null;
}

/** Appends a snapshot of the case as it is now. Never put complaint text in `reason`. */
export const recordHistory = (
  tx: Tx,
  item: Grievance,
  now: Date,
  reason: string,
  extra: { dueAt?: Date | null; publicUpdate?: string } = {},
) =>
  tx.grievanceHistory.create({
    data: {
      grievanceId: item.id,
      status: item.status,
      departmentId: item.departmentId,
      assigneeId: item.assigneeId,
      dueAt: item.escalationDueAt ?? item.dueAt,
      policyVersionId: item.policyVersionId,
      escalationLevel: item.escalationLevel,
      reason,
      createdAt: now,
      ...extra,
    },
  });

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
