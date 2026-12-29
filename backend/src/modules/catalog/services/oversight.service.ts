import type {
  AgentRunItem,
  AuditEntry,
  IntegrationStatus,
  listAgentRunsSchema,
  listAuditSchema,
  Page,
  WhatsAppLink,
} from '@hackfusion/shared';
import { Inject, Injectable } from '@nestjs/common';
import type { z } from 'zod';
import { ENV } from '../../../config/config.module.js';
import type { Env } from '../../../config/env.js';
import {
  EMBEDDING_MODEL,
  ModelRegistry,
} from '../../../integrations/ai/model-registry.js';
import { LiveVoiceProvider } from '../../../integrations/live-voice/live-voice.provider.js';
import { WhatsAppSender } from '../../../integrations/whatsapp/whatsapp.sender.js';
import { PrismaService } from '../../../prisma/prisma.service.js';

/** What admins need to keep the system healthy. Contains no complaint text. */
@Injectable()
export class OversightService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly models: ModelRegistry,
    private readonly voice: LiveVoiceProvider,
    private readonly whatsapp: WhatsAppSender,
    @Inject(ENV) private readonly env: Env,
  ) {}

  async audit({
    action,
    grievanceId,
    cursor,
    limit,
  }: z.output<typeof listAuditSchema>): Promise<Page<AuditEntry>> {
    const items = await this.prisma.auditLog.findMany({
      where: { action, grievanceId },
      include: { user: { select: { id: true, name: true, role: true } } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
    });
    const page = items.slice(0, limit);
    return {
      items: page.map((item) => ({
        id: item.id,
        at: item.createdAt.toISOString(),
        actor: item.actor,
        // Admins do not learn which citizen acted on which case.
        user: item.user?.role === 'CITIZEN' ? null : item.user,
        action: item.action,
        entityType: item.entityType,
        entityId: item.entityId,
        summary: item.summary,
      })),
      nextCursor: items.length > limit ? page[page.length - 1].id : null,
    };
  }

  async agentRuns({
    status,
    cursor,
    limit,
  }: z.output<typeof listAgentRunsSchema>): Promise<Page<AgentRunItem>> {
    const items = await this.prisma.agentRun.findMany({
      where: { status },
      include: { steps: { orderBy: { sequence: 'asc' } } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
    });
    const page = items.slice(0, limit);
    return {
      items: page.map((run) => ({
        id: run.id,
        trigger: run.trigger,
        status: run.status,
        error: run.lastError,
        traceId: run.traceId,
        createdAt: run.createdAt.toISOString(),
        durationMs:
          run.startedAt && run.finishedAt
            ? run.finishedAt.getTime() - run.startedAt.getTime()
            : null,
        steps: run.steps.map((step) => ({
          agent: step.agent,
          model: step.model,
          inputTokens: step.inputTokens,
          outputTokens: step.outputTokens,
          rule: step.policyRule,
        })),
      })),
      nextCursor: items.length > limit ? page[page.length - 1].id : null,
    };
  }

  async integrations(): Promise<IntegrationStatus[]> {
    const { env } = this;
    const [past, prepared, failed] = await Promise.all([
      this.prisma.historicalGrievance.count(),
      this.prisma.historicalGrievance.count({
        where: { embeddingModel: EMBEDDING_MODEL },
      }),
      this.prisma.notificationDelivery.groupBy({
        by: ['channel'],
        where: { status: 'FAILED' },
        _count: true,
      }),
    ]);
    const failures = (channel: string) => {
      const count = failed.find((f) => f.channel === channel)?._count ?? 0;
      return count > 0 ? `${count} failed messages` : null;
    };
    const setUp = (ready: unknown) =>
      (ready ? 'live' : 'off') as 'live' | 'off';
    return [
      {
        name: 'SMS',
        mode: env.SMS_DRIVER === 'mock' ? 'mock' : 'live',
        detail: failures('SMS'),
      },
      {
        name: 'Email',
        mode: env.EMAIL_DRIVER === 'mock' ? 'mock' : 'live',
        detail: failures('EMAIL'),
      },
      {
        name: 'WhatsApp',
        mode: whatsappMode(this.whatsapp.status().state),
        detail: failures('WHATSAPP'),
      },
      {
        name: 'Phone calls',
        mode: setUp(env.VAPI_WEBHOOK_SECRET),
        detail: null,
      },
      {
        name: 'Assistant',
        mode: setUp(this.models.language('main')),
        detail: `${env.AGENT_PROVIDER}, ${env.AGENT_MODEL}`,
      },
      {
        name: 'Live voice',
        mode: setUp(this.voice.available),
        detail: env.LIVE_MODEL,
      },
      {
        name: 'Similar case search',
        mode: setUp(this.models.embedding()),
        detail: `${prepared} of ${past} past cases prepared`,
      },
      {
        name: 'Tracing',
        mode: setUp(env.LANGFUSE_PUBLIC_KEY && env.LANGFUSE_SECRET_KEY),
        detail: null,
      },
    ];
  }
}

const whatsappMode = (
  state: WhatsAppLink['state'],
): IntegrationStatus['mode'] => {
  if (state === 'mock') return 'mock';
  return state === 'connected' ? 'live' : 'off';
};
