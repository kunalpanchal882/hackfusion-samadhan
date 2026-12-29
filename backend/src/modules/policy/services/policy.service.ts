import type {
  EvaluatePolicyQuery,
  PolicyDecision,
  PolicyLog,
} from '@hackfusion/shared';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { ClockService } from '../../clock/services/clock.service.js';
import { dueAt, indiaDate, type PolicyRules } from '../domain/policy-rules.js';
import { toLogEntry } from '../mappers/policy-log.mapper.js';
import { toQuestion } from '../mappers/question.mapper.js';
import { loadRules, lockPolicyForUse } from './policy-store.js';

@Injectable()
export class PolicyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
  ) {}

  /**
   * Rules in force now, read from the database so an activation applies without a restart.
   * Pass a transaction when creating or changing a ticket: the shared lock then keeps an
   * activation from slipping in between reading the rules and saving the ticket.
   */
  async activeRules(tx?: Prisma.TransactionClient): Promise<PolicyRules> {
    if (tx) await lockPolicyForUse(tx);
    const db = tx ?? this.prisma;
    const version = await db.policyVersion.findFirst({
      where: { status: 'ACTIVE' },
      select: { id: true },
    });
    if (!version) throw new ConflictException('No policy is active yet');
    return loadRules(db, version.id);
  }

  async evaluate({
    categoryId,
    taluka,
    submittedOn,
  }: EvaluatePolicyQuery): Promise<PolicyDecision> {
    const rules = await this.activeRules();
    const policy = rules.find(categoryId, taluka);
    if (!policy) throw new NotFoundException('Category not in active policy');
    const department = await this.prisma.department.findUniqueOrThrow({
      where: { id: policy.departmentId },
    });
    const submittedAt = submittedOn
      ? new Date(`${submittedOn}T12:00:00+05:30`)
      : this.clock.now();
    return {
      version: rules.versionId,
      departmentId: department.id,
      departmentName: department.name,
      slaDays: policy.slaDays,
      dueOn: indiaDate(dueAt(submittedAt, policy.slaDays)),
      reviewRequired: policy.reviewRequired,
      identityProtected: policy.identityProtected,
      usedLocalRule: policy.usedLocalRule,
      evidenceMode: policy.category.evidenceMode,
      supervisorHours: policy.category.supervisorHours,
      seniorOfficerHours: policy.category.seniorOfficerHours,
      questions: policy.questions.map(toQuestion),
    };
  }

  async log(): Promise<PolicyLog> {
    const [versions, imports] = await Promise.all([
      this.prisma.policyVersion.findMany({
        orderBy: { sequence: 'desc' },
        select: { id: true, status: true, activatedAt: true },
      }),
      this.prisma.policyImport.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
        select: {
          id: true,
          versionId: true,
          status: true,
          errors: true,
          summary: true,
          createdAt: true,
          importedBy: { select: { id: true, name: true } },
        },
      }),
    ]);
    return {
      versions: versions.map((version) => ({
        ...version,
        activatedAt: version.activatedAt?.toISOString() ?? null,
      })),
      imports: imports.map(toLogEntry),
    };
  }
}
