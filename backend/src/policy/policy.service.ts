import type {
  EvaluatePolicyQuery,
  IntakeQuestion,
  PolicyDecision,
  PolicyImportResult,
  PolicyImportSummary,
  PolicyProblem,
} from '@hackfusion/shared';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ClockService } from '../clock/clock.service.js';
import { DEFAULT_CONFIDENCE_THRESHOLD } from '../constants/policy.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  FINISHED_CASE,
  notify,
  OPEN_TASK,
  pickDutyOfficer,
  pickSupervisor,
  queueWorkOrder,
} from '../tasks/case-support.js';
import {
  type FieldRow,
  hashPolicy,
  parsePolicy,
  type ParsedPolicy,
  type PolicySource,
} from './policy-files.js';
import {
  dueAt,
  type EffectivePolicy,
  findUnanswered,
  indiaDate,
  PolicyRules,
} from './policy-rules.js';

type Tx = Prisma.TransactionClient;

/** Any fixed number works, as long as nothing else in this database uses it. */
const POLICY_LOCK = 7_301_001;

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
  async activeRules(tx?: Tx): Promise<PolicyRules> {
    if (tx) {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock_shared(${POLICY_LOCK}::bigint)`;
    }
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

  async log() {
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
    return { versions, imports };
  }

  /** Applies a complete snapshot and updates open tickets, or changes nothing at all. */
  async import(
    version: string,
    files: PolicySource,
    importedById: string | null,
  ): Promise<PolicyImportResult> {
    const contentHash = hashPolicy(version, files);
    const attempt = { versionId: version, contentHash, importedById };
    const { policy, problems } = parsePolicy(files);

    try {
      if (problems.length > 0) throw new PolicyRejected(problems);
      return await this.prisma.$transaction(
        async (tx) => {
          await tx.$executeRaw`SELECT pg_advisory_xact_lock(${POLICY_LOCK}::bigint)`;
          const applied = await tx.policyVersion.findUnique({
            where: { id: version },
          });
          if (applied?.contentHash === contentHash) {
            await tx.policyImport.create({
              data: { ...attempt, status: 'UNCHANGED' },
            });
            return { version, status: 'UNCHANGED' as const, summary: null };
          }
          const active = await tx.policyVersion.findFirst({
            where: { status: 'ACTIVE' },
          });
          const sequence = Number(version.slice(1));
          const expected = (active?.sequence ?? 0) + 1;
          if (applied) {
            throw rejectVersion(
              `${version} was already applied with different content`,
            );
          }
          if (sequence !== expected) {
            throw rejectVersion(
              `Apply updates in order. The next one is V${expected}`,
            );
          }

          const previous = active && (await loadRules(tx, active.id));
          await this.store(tx, version, sequence, contentHash, policy);
          const cases = await this.updateOpenCases(
            tx,
            previous,
            new PolicyRules(version, policy),
          );
          const summary: PolicyImportSummary = {
            categories: policy.categories.length,
            localRules: policy.localRules.length,
            fields: policy.fields.length,
            ...cases,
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
          return { version, status: 'ACTIVATED' as const, summary };
        },
        { timeout: 60_000, maxWait: 10_000 },
      );
    } catch (error) {
      if (!(error instanceof PolicyRejected)) throw error;
      // Logged outside the transaction, which has already rolled back.
      await this.prisma.policyImport.create({
        data: {
          ...attempt,
          status: 'REJECTED',
          errors: error.problems.map((problem) => ({ ...problem })),
        },
      });
      const active = await this.prisma.policyVersion.findFirst({
        where: { status: 'ACTIVE' },
      });
      throw new BadRequestException({
        statusCode: 400,
        error: 'Policy rejected',
        message: `${version} was not applied. ${active?.id ?? 'No policy'} is still active.`,
        activeVersion: active?.id ?? null,
        problems: error.problems,
      });
    }
  }

  private async store(
    tx: Tx,
    version: string,
    sequence: number,
    contentHash: string,
    policy: ParsedPolicy,
  ) {
    for (const { id, ...department } of policy.departments) {
      await tx.department.upsert({
        where: { id },
        create: { id, ...department },
        update: department,
      });
    }

    await tx.grievanceCategory.updateMany({
      where: { id: { notIn: policy.categories.map((c) => c.categoryId) } },
      data: { active: false },
    });
    for (const row of policy.categories) {
      const current = {
        category: row.category,
        subcategory: row.subcategory,
        responsibleDepartmentId: row.departmentId,
        defaultAssignee: row.defaultAssignee,
        slaDays: row.slaDays,
        sensitive: row.sensitive,
        identityHiding: row.identityHiding,
        defaultPriority: row.defaultPriority,
        autoResolutionAllowed: row.autoResolutionAllowed,
        active: true,
      };
      await tx.grievanceCategory.upsert({
        where: { id: row.categoryId },
        create: {
          id: row.categoryId,
          ...current,
          confidenceThreshold: row.autoResolutionAllowed
            ? DEFAULT_CONFIDENCE_THRESHOLD
            : null,
        },
        update: current,
      });
    }

    await tx.policyVersion.updateMany({
      where: { status: 'ACTIVE' },
      data: { status: 'SUPERSEDED' },
    });
    await tx.policyVersion.create({
      data: {
        id: version,
        sequence,
        contentHash,
        status: 'ACTIVE',
        activatedAt: this.clock.now(),
      },
    });
    await tx.policyCategory.createMany({
      data: policy.categories.map(
        ({ category: _category, subcategory: _subcategory, ...row }) => ({
          versionId: version,
          ...row,
        }),
      ),
    });
    await tx.policyLocalRule.createMany({
      data: policy.localRules.map((row) => ({ versionId: version, ...row })),
    });
    await tx.policyField.createMany({
      data: policy.fields.map((row) => ({ versionId: version, ...row })),
    });
  }

  /** Finished tickets keep the rules they were decided under. */
  private async updateOpenCases(
    tx: Tx,
    previous: PolicyRules | null,
    next: PolicyRules,
  ) {
    const cases = await tx.grievance.findMany({
      where: {
        categoryId: { not: null },
        status: { notIn: [...FINISHED_CASE] },
      },
      include: {
        tasks: { where: { status: { in: [...OPEN_TASK] } } },
        identity: { select: { conversation: { select: { citizenId: true } } } },
      },
    });
    const now = this.clock.now();
    const counts = { casesChanged: 0, tasksMoved: 0, detailsRequested: 0 };

    for (const item of cases) {
      const policy = next.find(item.categoryId!, item.taluka);
      if (!policy) {
        // The category left the policy, so a person must decide. Nothing is guessed.
        await tx.grievance.update({
          where: { id: item.id },
          data: { reviewRequired: true },
        });
        continue;
      }
      const missingDetails = findUnanswered(
        policy.questions,
        item.answers as Record<string, unknown>,
      );
      if (!item.submittedAt) {
        await tx.grievance.update({
          where: { id: item.id },
          data: { missingDetails, policyVersionId: next.versionId },
        });
        continue;
      }

      const before = previous?.find(item.categoryId!, item.taluka);
      const moved = hasNewDepartment(before, policy, item.departmentId);
      const departmentId = moved ? policy.departmentId : item.departmentId;
      const assigneeId = moved
        ? await pickDutyOfficer(tx, policy.departmentId)
        : item.assigneeId;
      const caseDueAt = dueAt(item.submittedAt, policy.slaDays);
      const newQuestions = missingDetails.filter(
        (field) => !item.missingDetails.includes(field),
      );

      for (const task of item.tasks) {
        const taskPolicy = next.find(task.categoryId, item.taluka);
        if (!taskPolicy) continue;
        const taskMoved =
          !task.heldAt &&
          hasNewDepartment(
            previous?.find(task.categoryId, item.taluka),
            taskPolicy,
            task.departmentId,
          );
        const taskOfficer = !taskMoved
          ? task.assigneeId
          : task.primary
            ? assigneeId
            : await pickDutyOfficer(tx, taskPolicy.departmentId);
        const taskDueAt = dueAt(item.submittedAt, taskPolicy.slaDays);
        await tx.departmentTask.update({
          where: { id: task.id },
          data: {
            slaDays: taskPolicy.slaDays,
            dueAt: taskDueAt,
            ...(taskMoved && {
              departmentId: taskPolicy.departmentId,
              assigneeId: taskOfficer,
              // The new department has not started, whatever the old one did.
              status: 'PENDING',
              startedAt: null,
            }),
          },
        });
        if (!taskMoved) continue;
        counts.tasksMoved++;
        // A pending request names the old department, so it no longer applies.
        await tx.transferRequest.updateMany({
          where: { taskId: task.id, status: 'PENDING' },
          data: {
            status: 'REJECTED',
            reviewNote: `Policy ${next.versionId} moved this task`,
            reviewedAt: this.clock.now(),
          },
        });
        await queueWorkOrder(tx, {
          key: `policy:${next.versionId}:${task.id}`,
          kind: 'TRANSFER',
          grievanceId: item.id,
          taskId: task.id,
          departmentId: taskPolicy.departmentId,
          dueAt: taskDueAt,
        });
        if (taskOfficer) {
          await notify(tx, [taskOfficer], {
            topic: 'task.assigned',
            key: `policy:${next.versionId}:${task.id}`,
            grievanceId: item.id,
            variables: { taskId: task.id },
          });
        }
      }

      const changed =
        moved ||
        item.slaDays !== policy.slaDays ||
        item.reviewRequired !== (item.reviewRequired || policy.reviewRequired);
      await tx.grievance.update({
        where: { id: item.id },
        data: {
          departmentId,
          assigneeId,
          slaDays: policy.slaDays,
          dueAt: caseDueAt,
          missingDetails,
          ...(missingDetails.length === 0
            ? { replyRequestedAt: null }
            : newQuestions.length > 0 && {
                replyRequestedAt: now,
                replyReminders: 0,
              }),
          // The supervisor level belongs to whichever department now leads the case.
          ...(moved &&
            item.escalationLevel === 'SUPERVISOR' && {
              escalationOwnerId: await pickSupervisor(tx, policy.departmentId),
            }),
          policyVersionId: next.versionId,
          evidenceMode: policy.category.evidenceMode,
          autoResolutionAllowed: policy.category.autoResolutionAllowed,
          // An update can add protection to an existing case. It never removes any.
          reviewRequired: item.reviewRequired || policy.reviewRequired,
          sensitive: item.sensitive || policy.category.sensitive,
          identityHiding: item.identityHiding || policy.category.identityHiding,
        },
      });

      const citizenId = item.identity?.conversation.citizenId;
      if (newQuestions.length > 0) {
        counts.detailsRequested++;
        if (citizenId) {
          await notify(tx, [citizenId], {
            topic: 'details.requested',
            key: `policy:${next.versionId}:${item.id}`,
            grievanceId: item.id,
            variables: { fields: newQuestions },
          });
        }
      }
      if (!changed && newQuestions.length === 0) continue;
      counts.casesChanged++;
      await tx.grievanceHistory.create({
        data: {
          grievanceId: item.id,
          status: item.status,
          departmentId,
          assigneeId,
          dueAt: caseDueAt,
          policyVersionId: next.versionId,
          escalationLevel: item.escalationLevel,
          createdAt: now,
          reason: [
            `Policy ${next.versionId} applied.`,
            moved && `Department ${item.departmentId} to ${departmentId}.`,
            item.slaDays !== policy.slaDays &&
              `SLA ${item.slaDays} to ${policy.slaDays} days from submission.`,
            newQuestions.length > 0 &&
              `New questions: ${newQuestions.join(', ')}.`,
          ]
            .filter(Boolean)
            .join(' '),
        },
      });
    }
    return { casesReviewed: cases.length, ...counts };
  }
}

/**
 * Moves work only when the rule itself changed. A person who transferred a case by hand made a
 * decision that an unrelated policy update must not undo.
 */
function hasNewDepartment(
  before: EffectivePolicy | null | undefined,
  after: EffectivePolicy,
  currentId: string | null,
) {
  return (
    before?.departmentId !== after.departmentId &&
    currentId !== after.departmentId
  );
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

async function loadRules(db: Tx, versionId: string): Promise<PolicyRules> {
  const { categories, localRules, fields } =
    await db.policyVersion.findUniqueOrThrow({
      where: { id: versionId },
      include: {
        categories: {
          include: {
            category: { select: { category: true, subcategory: true } },
          },
        },
        localRules: true,
        fields: true,
      },
    });
  return new PolicyRules(versionId, {
    categories: categories.map((row) => ({ ...row, ...row.category })),
    localRules,
    fields,
  });
}

function toQuestion(field: FieldRow): IntakeQuestion {
  const { fieldId, prompt, type, min, max, options } = field;
  return { fieldId, prompt, type, min, max, options };
}
