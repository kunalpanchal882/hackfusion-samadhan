import { Injectable } from '@nestjs/common';
import {
  type TracedRun,
  traceStep,
} from '../../../integrations/tracing/tracing.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { TRIAGE_TRIGGER } from '../../case-core/case-events.js';
import { PolicyService } from '../../policy/services/policy.service.js';
import { categoryName } from '../domain/trace-views.js';

/** The parts of a trace that no single step knows: what came in, and what went out at the end. */
@Injectable()
export class CaseTracesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly policy: PolicyService,
  ) {}

  /** Uses the conversation as the session, so the chat and the checks appear together. */
  async describe(grievanceId: string, trigger: string): Promise<TracedRun> {
    const item = await this.prisma.grievance.findUniqueOrThrow({
      where: { id: grievanceId },
      select: {
        reference: true,
        sensitive: true,
        identityHiding: true,
        identity: { select: { conversationId: true } },
      },
    });
    const isProtected = item.sensitive || item.identityHiding;
    const decides = trigger === TRIAGE_TRIGGER;
    const job = decides ? 'Complaint decision' : 'Repair photo check';
    return {
      name: isProtected ? `${job} · protected` : `${job} · ${item.reference}`,
      type: 'chain',
      sessionId: item.identity?.conversationId,
      tags: [trigger, isProtected ? 'protected' : 'standard'],
      input: {
        task: decides
          ? 'Check a confirmed complaint and decide who answers it'
          : 'Check whether the photos show the repair',
      },
    };
  }

  /** Shows the complaint that the intake agent passes to the policy agent. */
  async handover(grievanceId: string): Promise<void> {
    await traceStep(
      {
        name: 'Intake Agent → Policy Agent',
        type: 'agent',
        input: { from: 'Intake Agent', confirmedBy: 'the citizen' },
      },
      () => this.handedOver(grievanceId),
      (facts) => ({ to: 'Policy Agent', ...facts }),
    );
  }

  private async handedOver(id: string) {
    const steps = { select: { toolCalls: true } };
    const conversation = {
      select: { origin: true, runs: { select: { steps } } },
    };
    const [item, rules] = await Promise.all([
      this.prisma.grievance.findUniqueOrThrow({
        where: { id },
        include: {
          department: { select: { name: true } },
          identity: { select: { conversation } },
          _count: { select: { attachments: true } },
        },
      }),
      this.policy.activeRules(),
    ]);
    const isProtected = item.sensitive || item.identityHiding;
    const chat = item.identity?.conversation;
    const runs = chat?.runs ?? [];
    return {
      channel: chat?.origin,
      turns: runs.length,
      toolsUsed: runs
        .flatMap((run) => run.steps)
        .flatMap(({ toolCalls }) => (toolCalls as string[] | null) ?? []),
      ...(isProtected
        ? { category: 'Protected, not shown' }
        : {
            category: categoryName(rules, item.categoryId),
            taluka: item.taluka,
            department: item.department?.name,
            questionsAnswered: Object.keys(item.answers ?? {}),
            files: item._count.attachments,
          }),
      sensitive: item.sensitive,
      identityHiding: item.identityHiding,
      priority: item.priority,
      deadlineDays: item.slaDays,
      question: isProtected
        ? 'Who may handle this protected complaint?'
        : 'May this complaint get an automatic answer, or must a person decide?',
    };
  }

  /** What people and other systems were told so far. */
  async actions(grievanceId: string): Promise<void> {
    await traceStep(
      { name: 'Notifications and webhooks', type: 'tool' },
      () =>
        Promise.all([
          this.prisma.notification.findMany({
            where: { grievanceId },
            orderBy: { createdAt: 'asc' },
            select: {
              topic: true,
              recipient: { select: { role: true } },
              deliveries: { select: { channel: true, status: true } },
            },
          }),
          this.prisma.workOrder.findMany({
            where: { grievanceId },
            orderBy: { createdAt: 'asc' },
            select: { kind: true, status: true },
          }),
        ]),
      ([messages, workOrders]) => ({
        messages: messages.map(({ topic, recipient, deliveries }) => ({
          topic,
          to: recipient.role,
          sentBy: [
            'APP',
            ...deliveries.map(({ channel, status }) => `${channel} ${status}`),
          ],
        })),
        workOrderWebhooks: workOrders,
      }),
    );
  }
}
