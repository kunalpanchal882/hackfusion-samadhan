import type { Prisma } from '../../../generated/prisma/client.js';
import { DEFAULT_CONFIDENCE_THRESHOLD } from '../../../constants/policy.js';
import type { ParsedPolicy } from '../domain/policy-types.js';
import { PolicyRules } from '../domain/policy-rules.js';

type Tx = Prisma.TransactionClient;

/** Any fixed number works, as long as nothing else in this database uses it. */
const POLICY_LOCK = 7_301_001;

/** Waits for every open ticket change to finish, and holds new ones back. */
export const lockPolicyForChange = (tx: Tx) =>
  tx.$executeRaw`SELECT pg_advisory_xact_lock(${POLICY_LOCK}::bigint)`;

/** Many ticket changes can hold this together. An activation cannot. */
export const lockPolicyForUse = (tx: Tx) =>
  tx.$executeRaw`SELECT pg_advisory_xact_lock_shared(${POLICY_LOCK}::bigint)`;

export async function loadRules(
  db: Tx,
  versionId: string,
): Promise<PolicyRules> {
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

/** Saves a checked snapshot and makes it the only active version. */
export async function storePolicy(
  tx: Tx,
  version: { id: string; contentHash: string; activatedAt: Date },
  policy: ParsedPolicy,
) {
  for (const { id, ...department } of policy.departments) {
    await tx.department.upsert({
      where: { id },
      create: { id, ...department },
      update: department,
    });
  }
  await updateCategories(tx, policy);

  await tx.policyVersion.updateMany({
    where: { status: 'ACTIVE' },
    data: { status: 'SUPERSEDED' },
  });
  await tx.policyVersion.create({
    data: {
      ...version,
      sequence: Number(version.id.slice(1)),
      status: 'ACTIVE',
    },
  });
  const versionId = version.id;
  await tx.policyCategory.createMany({
    data: policy.categories.map(
      ({ category: _category, subcategory: _subcategory, ...row }) => ({
        versionId,
        ...row,
      }),
    ),
  });
  await tx.policyLocalRule.createMany({
    data: policy.localRules.map((row) => ({ versionId, ...row })),
  });
  await tx.policyField.createMany({
    data: policy.fields.map((row) => ({ versionId, ...row })),
  });
}

/** Keeps the category table, which other tables join to, in step with the active version. */
async function updateCategories(tx: Tx, { categories }: ParsedPolicy) {
  await tx.grievanceCategory.updateMany({
    where: { id: { notIn: categories.map((c) => c.categoryId) } },
    data: { active: false },
  });
  for (const row of categories) {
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
}
