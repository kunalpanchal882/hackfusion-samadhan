import type {
  PolicyImportResult,
  PolicyImportSummary,
  PolicyProblem,
} from '@hackfusion/shared';
import { BadRequestException, Injectable } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { ClockService } from '../../clock/services/clock.service.js';
import { hashPolicy, parsePolicy } from '../domain/policy-files.js';
import type { ParsedPolicy } from '../domain/policy-types.js';
import type { PolicySource } from '../domain/policy-csv.js';
import { PolicyRules } from '../domain/policy-rules.js';
import { PolicyRolloutService } from './policy-rollout.service.js';
import { loadRules, lockPolicyForChange, storePolicy } from './policy-store.js';

interface Attempt {
  versionId: string;
  contentHash: string;
  importedById: string | null;
}

/** Applies a complete snapshot and updates open tickets, or changes nothing at all. */
@Injectable()
export class PolicyImportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
    private readonly rollout: PolicyRolloutService,
  ) {}

  async import(
    version: string,
    files: PolicySource,
    importedById: string | null,
  ): Promise<PolicyImportResult> {
    const attempt: Attempt = {
      versionId: version,
      contentHash: hashPolicy(version, files),
      importedById,
    };
    const { policy, problems } = parsePolicy(files);
    try {
      if (problems.length > 0) throw new PolicyRejected(problems);
      return await this.prisma.$transaction(
        (tx) => this.activate(tx, attempt, policy),
        { timeout: 60_000, maxWait: 10_000 },
      );
    } catch (error) {
      if (!(error instanceof PolicyRejected)) throw error;
      return this.reject(attempt, error.problems);
    }
  }

  private async activate(
    tx: Prisma.TransactionClient,
    attempt: Attempt,
    policy: ParsedPolicy,
  ): Promise<PolicyImportResult> {
    await lockPolicyForChange(tx);
    const { versionId: version, contentHash, importedById } = attempt;
    const applied = await tx.policyVersion.findUnique({
      where: { id: version },
    });
    if (applied?.contentHash === contentHash) {
      await tx.policyImport.create({
        data: { ...attempt, status: 'UNCHANGED' },
      });
      return { version, status: 'UNCHANGED', summary: null };
    }
    const active = await tx.policyVersion.findFirst({
      where: { status: 'ACTIVE' },
    });
    const next = `V${(active?.sequence ?? 0) + 1}`;
    if (applied) {
      throw rejectVersion(
        `${version} was already applied with different content`,
      );
    }
    if (version !== next) {
      throw rejectVersion(`Apply updates in order. The next one is ${next}`);
    }

    const previous = active && (await loadRules(tx, active.id));
    await storePolicy(
      tx,
      { id: version, contentHash, activatedAt: this.clock.now() },
      policy,
    );
    const summary: PolicyImportSummary = {
      categories: policy.categories.length,
      localRules: policy.localRules.length,
      fields: policy.fields.length,
      ...(await this.rollout.apply(
        tx,
        previous,
        new PolicyRules(version, policy),
      )),
    };
    await tx.policyImport.create({
      data: { ...attempt, status: 'ACTIVATED', summary: { ...summary } },
    });
    await tx.auditLog.create({
      data: {
        actor: importedById ? 'HUMAN_OFFICER' : 'SYSTEM',
        userId: importedById,
        action: 'POLICY_ACTIVATED',
        entityType: 'PolicyVersion',
        entityId: version,
        summary: `Policy ${version} replaced ${active?.id ?? 'no policy'}`,
        metadata: { ...summary },
      },
    });
    return { version, status: 'ACTIVATED', summary };
  }

  /** Logs outside the import transaction, which has already rolled back. */
  private async reject(
    attempt: Attempt,
    problems: PolicyProblem[],
  ): Promise<never> {
    await this.prisma.policyImport.create({
      data: {
        ...attempt,
        status: 'REJECTED',
        errors: problems.map((problem) => ({ ...problem })),
      },
    });
    const active = await this.prisma.policyVersion.findFirst({
      where: { status: 'ACTIVE' },
    });
    throw new BadRequestException({
      statusCode: 400,
      error: 'Policy rejected',
      message: `${attempt.versionId} was not applied. ${active?.id ?? 'No policy'} is still active.`,
      activeVersion: active?.id ?? null,
      problems,
    });
  }
}

class PolicyRejected extends Error {
  constructor(readonly problems: PolicyProblem[]) {
    super('Policy rejected');
  }
}

const rejectVersion = (message: string) =>
  new PolicyRejected([
    { file: null, row: null, id: null, column: null, message },
  ]);
