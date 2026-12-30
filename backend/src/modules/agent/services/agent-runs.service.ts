import { ConflictException, Injectable } from '@nestjs/common';
import { RUN_LEASE_MS } from '../../../constants/agent.js';
import type { AgentKind, Prisma } from '../../../generated/prisma/client.js';
import {
  type TracedRun,
  traceRun,
} from '../../../integrations/tracing/tracing.js';
import { PrismaService } from '../../../prisma/prisma.service.js';

export interface StepRecord {
  agent: AgentKind;
  model?: string;
  /** Versions and counts only. Never prompt text or citizen text. */
  input: Prisma.InputJsonObject;
  /** Tool names only. */
  tools?: string[];
  inputTokens?: number;
  outputTokens?: number;
  /** Findings to keep with the step. Redact any free text first. */
  details?: Partial<Prisma.AgentStepUncheckedCreateInput>;
}

/** The durable record of what the assistant did. Holds no citizen text. */
@Injectable()
export class AgentRunsService {
  constructor(private readonly prisma: PrismaService) {}

  /** One turn at a time per conversation, so two replies never edit one draft together. */
  async start(conversationId: string, trigger: string): Promise<string> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${conversationId}, 1))`;
      const now = new Date();
      const active = await tx.agentRun.findFirst({
        where: {
          conversationId,
          status: 'RUNNING',
          leaseUntil: { gt: now },
        },
        select: { id: true },
      });
      if (active) {
        throw new ConflictException('The assistant is still replying');
      }
      const run = await tx.agentRun.create({
        data: {
          conversationId,
          trigger,
          status: 'RUNNING',
          nextAttemptAt: null,
          startedAt: now,
          leaseUntil: new Date(now.getTime() + RUN_LEASE_MS),
        },
      });
      return run.id;
    });
  }

  async recordStep(
    runId: string,
    sequence: number,
    step: StepRecord,
  ): Promise<string> {
    const now = new Date();
    const data = {
      ...step.details,
      runId,
      sequence,
      agent: step.agent,
      status: 'SUCCEEDED' as const,
      model: step.model,
      input: step.input,
      toolCalls: step.tools,
      inputTokens: step.inputTokens,
      outputTokens: step.outputTokens,
      finishedAt: now,
    };
    // A repeated attempt overwrites a step that other records already point to.
    const { id } = await this.prisma.agentStep.upsert({
      where: { runId_sequence: { runId, sequence } },
      create: data,
      update: data,
    });
    return id;
  }

  /** Runs the work in one trace, and keeps its ID with the run. */
  traced<T>(
    runId: string,
    run: TracedRun,
    work: (isTraced: boolean) => Promise<T>,
  ): Promise<T> {
    return traceRun(run, runId, async (traceId) => {
      if (traceId) {
        await this.prisma.agentRun.update({
          where: { id: runId },
          data: { traceId },
        });
      }
      return work(traceId !== null);
    });
  }

  /** `error` is a class name or code. Provider messages can repeat citizen text. */
  async finish(runId: string, error: string | null) {
    await this.prisma.agentRun.update({
      where: { id: runId },
      data: {
        status: error ? 'FAILED' : 'SUCCEEDED',
        lastError: error,
        finishedAt: new Date(),
        leaseUntil: null,
      },
    });
  }
}
