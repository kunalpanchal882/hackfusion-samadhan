import type { INestApplication } from '@nestjs/common';
import { dueAt } from '../src/modules/policy/domain/policy-rules.js';
import { PolicyService } from '../src/modules/policy/services/policy.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { pickDutyOfficer } from '../src/modules/case-core/assignment.js';
import { TaskPlanningService } from '../src/modules/tasks/services/task-planning.service.js';

/** Stands in for the submission endpoint, which phase 2 adds. */
export function submitCase(
  app: INestApplication,
  input: {
    citizenId: string;
    categoryId: string;
    taluka: string;
    submittedAt: Date;
    answers?: Record<string, string | number | boolean>;
  },
) {
  return app.get(PrismaService).$transaction(async (tx) => {
    const rules = await app.get(PolicyService).activeRules(tx);
    const policy = rules.find(input.categoryId, input.taluka)!;
    const [{ n }] = await tx.$queryRaw<
      { n: bigint }[]
    >`SELECT nextval('grievance_reference_seq') AS n`;
    const item = await tx.grievance.create({
      data: {
        reference: `SAM-2026-${String(n).padStart(6, '0')}`,
        status: 'ASSIGNED',
        language: 'EN',
        categoryId: input.categoryId,
        taluka: input.taluka,
        submittedAt: input.submittedAt,
        departmentId: policy.departmentId,
        assigneeId: await pickDutyOfficer(tx, policy.departmentId),
        slaDays: policy.slaDays,
        dueAt: dueAt(input.submittedAt, policy.slaDays),
        policyVersionId: rules.versionId,
        answers: input.answers ?? {},
        sensitive: policy.category.sensitive,
        identityHiding: policy.category.identityHiding,
        reviewRequired: policy.reviewRequired,
        identity: {
          create: {
            conversation: {
              create: { citizenId: input.citizenId, language: 'EN' },
            },
          },
        },
      },
    });
    await app.get(TaskPlanningService).openPrimaryTask(tx, item.id);
    return item;
  });
}
