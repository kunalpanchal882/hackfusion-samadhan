import type { Topic } from '../../constants/notifications/topics.js';
import type {
  Grievance,
  HistoryEvent,
  Prisma,
} from '../../generated/prisma/client.js';
import type { Actor } from '../auth/decorators/actor.js';

type Tx = Prisma.TransactionClient;

/**
 * Adds in-app notifications in the same transaction as the change. Repeating an event for the
 * same person has no effect. Never put complaint text or identity details in `variables`.
 */
export async function notify(
  tx: Tx,
  recipientIds: string[],
  event: {
    topic: Topic;
    key: string;
    grievanceId?: string;
    variables?: Prisma.InputJsonObject;
  },
) {
  const recipients = [...new Set(recipientIds)];
  await tx.notification.createMany({
    skipDuplicates: true,
    data: recipients.map((recipientId) => ({
      recipientId,
      topic: event.topic,
      deduplicationKey: event.key,
      grievanceId: event.grievanceId,
      variables: event.variables ?? {},
    })),
  });
  await announceInbox(tx, recipients);
}

/** Marks agent runs that check a newly submitted case. */
export const TRIAGE_TRIGGER = 'CASE_SUBMITTED';

/** Queues the checks in the same transaction as the submission, so none is ever lost. */
export const queueTriage = (tx: Tx, grievanceId: string) =>
  tx.agentRun.create({ data: { grievanceId, trigger: TRIAGE_TRIGGER } });

/** Marks agent runs that check repair photos. */
export const EVIDENCE_TRIGGER = 'EVIDENCE_ADDED';

export const queueEvidenceCheck = (tx: Tx, grievanceId: string) =>
  tx.agentRun.create({ data: { grievanceId, trigger: EVIDENCE_TRIGGER } });

export const INBOX_CHANNEL = 'inbox_changed';

/** Tells the citizen's open pages that a conversation or its draft changed. */
export const announceConversation = (
  db: Tx,
  userId: string,
  conversationId: string,
) =>
  db.$executeRaw`SELECT pg_notify(${INBOX_CHANNEL}, ${`${userId} ${conversationId}`})`;

/** Wakes open browsers once this transaction commits. A rollback cancels it. */
export async function announceInbox(tx: Tx, userIds: string[]) {
  for (const userId of userIds) {
    await tx.$executeRaw`SELECT pg_notify(${INBOX_CHANNEL}, ${userId})`;
  }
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

/** Appends a snapshot of the case as it is now. Never put complaint text in `reason`. */
export const recordHistory = (
  tx: Tx,
  item: Grievance,
  now: Date,
  event: HistoryEvent,
  reason: string,
  extra: { publicUpdate?: string; departmentId?: string } = {},
) =>
  tx.grievanceHistory.create({
    data: {
      grievanceId: item.id,
      event,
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

/** One row per action by a signed-in person. Never put complaint text or contact details in it. */
export const recordAudit = (
  tx: Tx,
  event: {
    /** Null for a person whose phone is not checked yet. */
    actor: Actor | null;
    action: string;
    entityType: 'Grievance' | 'DepartmentTask';
    entityId: string;
    grievanceId: string;
    metadata?: Prisma.InputJsonObject;
    now: Date;
  },
) =>
  tx.auditLog.create({
    data: {
      actor:
        (event.actor?.role ?? 'CITIZEN') === 'CITIZEN'
          ? 'CITIZEN'
          : 'HUMAN_OFFICER',
      userId: event.actor?.userId,
      action: event.action,
      entityType: event.entityType,
      entityId: event.entityId,
      grievanceId: event.grievanceId,
      summary: `${event.action} by ${event.actor?.role ?? 'GUEST'}`,
      metadata: event.metadata ?? {},
      createdAt: event.now,
    },
  });
